import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import { Transform, type Readable } from "node:stream";

/**
 * Matroska files muxed with the track list AFTER the media data.
 *
 * Some ffmpeg-muxed WEB releases (seen live: "Le.Meilleur.Patissier.S15E01…
 * -CANDIDE", Lavf58) write `Tracks` at the very end of the file and only
 * point to it from the SeekHead. ffmpeg/Plex/browsers follow the SeekHead;
 * Media3's MatroskaExtractor reads linearly, meets the first Cluster with no
 * track declared, exposes zero tracks and "plays" a black, silent timeline.
 *
 * Only the head of the file is read (no full scan): walking the Segment's
 * top-level children up to the first Cluster tells whether Tracks came first.
 */
const HEAD_BYTES = 256 * 1024;
const EBML_ID = 0x1a45dfa3;
const SEGMENT_ID = 0x18538067;
const TRACKS_ID = 0x1654ae6b;
const CLUSTER_ID = 0x1f43b675;

type Vint = { value: number; length: number; unknown: boolean };

export function readVint(buf: Uint8Array, pos: number, keepMarker: boolean): Vint | null {
  if (pos >= buf.length) return null;
  const first = buf[pos];
  let length = 1;
  let mask = 0x80;
  while (length <= 8 && !(first & mask)) { length++; mask >>= 1; }
  if (length > 8 || pos + length > buf.length) return null;
  let value = keepMarker ? first : first & (mask - 1);
  let allOnes = (first & (mask - 1)) === mask - 1;
  for (let i = 1; i < length; i++) {
    value = value * 256 + buf[pos + i];
    if (buf[pos + i] !== 0xff) allOnes = false;
  }
  return { value, length, unknown: !keepMarker && allOnes };
}

/** Pure check on the first bytes of a file — exported for tests. */
export function matroskaTracksAfterFirstCluster(head: Uint8Array): boolean {
  let pos = 0;
  const ebmlId = readVint(head, pos, true);
  if (!ebmlId || ebmlId.value !== EBML_ID) return false;
  const ebmlSize = readVint(head, pos + ebmlId.length, false);
  if (!ebmlSize || ebmlSize.unknown) return false;
  pos += ebmlId.length + ebmlSize.length + ebmlSize.value;

  const segId = readVint(head, pos, true);
  if (!segId || segId.value !== SEGMENT_ID) return false;
  const segSize = readVint(head, pos + segId.length, false);
  if (!segSize) return false;
  pos += segId.length + segSize.length;

  while (pos < head.length) {
    const id = readVint(head, pos, true);
    if (!id) return false;
    if (id.value === TRACKS_ID) return false;
    if (id.value === CLUSTER_ID) return true;
    const size = readVint(head, pos + id.length, false);
    if (!size || size.unknown) return false;
    pos += id.length + size.length + size.value;
  }
  // Head exhausted before Tracks or Cluster (huge attachments first): no verdict.
  return false;
}

const g = globalThis as typeof globalThis & { __movvizMkvLayout?: Map<string, boolean> };
const memo = (g.__movvizMkvLayout ??= new Map());
const MEMO_MAX = 5_000;

/** True when a local Matroska file needs a remux to be readable by Media3:
 *  pistes après les données ET relocation impossible (sinon lecture directe,
 *  octets corrigés à la volée par les routes de lecture locales). */
export async function mkvNeedsRemuxForLinearDemuxer(filePath: string | null | undefined): Promise<boolean> {
  if (!(await mkvTracksAfterData(filePath))) return false;
  return (await matroskaServePatches(filePath)).length === 0;
}

async function mkvTracksAfterData(filePath: string | null | undefined): Promise<boolean> {
  if (!filePath || !/\.(mkv|webm|mka)$/i.test(filePath)) return false;
  try {
    const handle = await fs.open(filePath, "r");
    try {
      const stat = await handle.stat();
      const key = `${filePath}|${stat.size}|${stat.mtimeMs}`;
      const known = memo.get(key);
      if (known !== undefined) return known;
      const head = new Uint8Array(Math.min(HEAD_BYTES, stat.size));
      await handle.read(head, 0, head.length, 0);
      const result = matroskaTracksAfterFirstCluster(head);
      if (memo.size >= MEMO_MAX) memo.clear();
      memo.set(key, result);
      return result;
    } finally {
      await handle.close();
    }
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------------ *
 * Relocation des pistes sans ré-encodage ni décalage d'octets.
 *
 * Ces mêmes fichiers (ffmpeg/Lavf58) réservent un élément Void juste avant le
 * premier Cluster. Quand la liste des pistes y tient, le serveur sert le
 * fichier avec Tracks recopié dans ce Void (le reste du Void redevient un Void
 * plus court), l'ancien Tracks de fin de fichier transformé en Void de même
 * taille et l'entrée Tracks de la SeekHead pointée vers la nouvelle place
 * (CRC-32 recalculé). Aucune taille d'élément ne change : les positions des
 * Cues restent exactes, la lecture directe et les sauts par plages d'octets
 * marchent comme pour un MKV ordinaire — plus de flux ffmpeg ni de transcodage.
 * ------------------------------------------------------------------------ */

const VOID_ID = 0xec;
const SEEKHEAD_ID = 0x114d9b74;
const SEEK_ID = 0x4dbb;
const SEEK_ID_ID = 0x53ab;
const SEEK_POSITION_ID = 0x53ac;
const CRC32_ID = 0xbf;
const MAX_TRACKS_BYTES = 1024 * 1024;

export interface BytePatch { offset: number; bytes: Uint8Array }

let crcTable: Uint32Array | null = null;
function crc32(data: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Élément Void d'exactement `total` octets (≥ 2), entête compris. */
function voidElement(total: number): Uint8Array | null {
  if (total < 2) return null;
  const out = new Uint8Array(total);
  out[0] = VOID_ID;
  if (total - 2 <= 126) {
    out[1] = 0x80 | (total - 2);
  } else {
    if (total < 9) return null;
    let n = total - 9;
    out[1] = 0x01;
    for (let i = 8; i >= 2; i--) { out[i] = n % 256; n = Math.floor(n / 256); }
  }
  return out;
}

function readUint(buf: Uint8Array, pos: number, len: number): number {
  let v = 0;
  for (let i = 0; i < len; i++) v = v * 256 + buf[pos + i];
  return v;
}

interface ChildElement { id: number; offset: number; dataOffset: number; size: number; end: number }

function children(buf: Uint8Array, from: number, to: number): ChildElement[] | null {
  const out: ChildElement[] = [];
  let pos = from;
  while (pos < to) {
    const id = readVint(buf, pos, true);
    if (!id) return null;
    const size = readVint(buf, pos + id.length, false);
    if (!size || size.unknown) return null;
    const dataOffset = pos + id.length + size.length;
    const end = dataOffset + size.value;
    if (end > to) return null;
    out.push({ id: id.value, offset: pos, dataOffset, size: size.value, end });
    pos = end;
  }
  return out;
}

/**
 * Patches à appliquer aux octets servis pour qu'un lecteur linéaire trouve les
 * pistes avant le premier Cluster, ou null si le fichier n'en a pas besoin ou
 * si la relocation n'est pas sûre (pas de Void assez grand, SeekHead absente…).
 * `readAt` lit des octets du fichier (fin de fichier pour l'ancien Tracks).
 */
export async function planMatroskaTracksRelocation(
  head: Uint8Array,
  fileSize: number,
  readAt: (offset: number, length: number) => Promise<Uint8Array>,
): Promise<BytePatch[] | null> {
  if (!matroskaTracksAfterFirstCluster(head)) return null;
  const ebmlId = readVint(head, 0, true);
  const ebmlSize = ebmlId && readVint(head, ebmlId.length, false);
  if (!ebmlId || !ebmlSize) return null;
  const segOffset = ebmlId.length + ebmlSize.length + ebmlSize.value;
  const segId = readVint(head, segOffset, true);
  const segSize = segId && readVint(head, segOffset + segId.length, false);
  if (!segId || !segSize) return null;
  const segData = segOffset + segId.length + segSize.length;

  // Éléments de premier niveau jusqu'au premier Cluster (tous dans l'en-tête).
  const top: ChildElement[] = [];
  let pos = segData;
  for (;;) {
    const id = readVint(head, pos, true);
    if (!id) return null;
    if (id.value === CLUSTER_ID) break;
    const size = readVint(head, pos + id.length, false);
    if (!size || size.unknown) return null;
    const dataOffset = pos + id.length + size.length;
    const end = dataOffset + size.value;
    if (end > head.length) return null;
    top.push({ id: id.value, offset: pos, dataOffset, size: size.value, end });
    pos = end;
  }

  const seekHead = top.find((e) => e.id === SEEKHEAD_ID);
  if (!seekHead) return null;
  const seekChildren = children(head, seekHead.dataOffset, seekHead.end);
  if (!seekChildren) return null;
  let tracksRel: number | null = null;
  let positionField: { offset: number; length: number } | null = null;
  for (const seek of seekChildren) {
    if (seek.id !== SEEK_ID) continue;
    const fields = children(head, seek.dataOffset, seek.end);
    if (!fields) return null;
    const idField = fields.find((f) => f.id === SEEK_ID_ID);
    const posField = fields.find((f) => f.id === SEEK_POSITION_ID);
    if (!idField || !posField || posField.size < 1 || posField.size > 8) continue;
    if (readUint(head, idField.dataOffset, idField.size) !== TRACKS_ID) continue;
    tracksRel = readUint(head, posField.dataOffset, posField.size);
    positionField = { offset: posField.dataOffset, length: posField.size };
  }
  if (tracksRel === null || !positionField) return null;

  const tracksAbs = segData + tracksRel;
  if (tracksAbs < pos || tracksAbs >= fileSize) return null;
  const tracksHead = await readAt(tracksAbs, Math.min(16, fileSize - tracksAbs));
  const tId = readVint(tracksHead, 0, true);
  const tSize = tId && readVint(tracksHead, tId.length, false);
  if (!tId || tId.value !== TRACKS_ID || !tSize || tSize.unknown) return null;
  const tracksTotal = tId.length + tSize.length + tSize.value;
  if (tracksTotal > MAX_TRACKS_BYTES || tracksAbs + tracksTotal > fileSize) return null;
  const tracks = await readAt(tracksAbs, tracksTotal);
  if (tracks.length !== tracksTotal) return null;

  // Le Void le plus proche du premier Cluster qui peut accueillir les pistes.
  const target = [...top].reverse().find((e) => {
    if (e.id !== VOID_ID) return false;
    const rest = e.end - e.offset - tracksTotal;
    return rest === 0 || (rest >= 2 && voidElement(rest) !== null);
  });
  if (!target) return null;
  const newRel = target.offset - segData;
  if (newRel >= 256 ** positionField.length) return null;

  const front = new Uint8Array(target.end - target.offset);
  front.set(tracks, 0);
  const filler = voidElement(front.length - tracksTotal);
  if (filler) front.set(filler, tracksTotal);
  const oldTracksVoid = voidElement(tracksTotal);
  if (!oldTracksVoid) return null;

  // SeekHead patchée (nouvelle position) + CRC-32 recalculé s'il y en a un.
  const seekHeadBytes = head.slice(seekHead.offset, seekHead.end);
  let n = newRel;
  for (let i = positionField.length - 1; i >= 0; i--) {
    seekHeadBytes[positionField.offset - seekHead.offset + i] = n % 256;
    n = Math.floor(n / 256);
  }
  const crcEl = seekChildren[0];
  if (crcEl && crcEl.id === CRC32_ID && crcEl.size === 4) {
    const covered = seekHeadBytes.subarray(crcEl.end - seekHead.offset);
    const value = crc32(covered);
    const at = crcEl.dataOffset - seekHead.offset;
    for (let i = 0; i < 4; i++) seekHeadBytes[at + i] = (value >>> (8 * i)) & 0xff;
  }

  return [
    { offset: seekHead.offset, bytes: seekHeadBytes },
    { offset: target.offset, bytes: front },
    { offset: tracksAbs, bytes: oldTracksVoid },
  ];
}

const planMemo = (g as typeof g & { __movvizMkvPatches?: Map<string, BytePatch[] | null> }).__movvizMkvPatches ??= new Map();

/** Patches de lecture d'un fichier local ([] = servir tel quel). Mémorisé par fichier. */
export async function matroskaServePatches(filePath: string | null | undefined): Promise<BytePatch[]> {
  if (!filePath || !/\.(mkv|webm|mka)$/i.test(filePath)) return [];
  try {
    const handle = await fs.open(filePath, "r");
    try {
      const stat = await handle.stat();
      const key = `${filePath}|${stat.size}|${stat.mtimeMs}`;
      const known = planMemo.get(key);
      if (known !== undefined) return known ?? [];
      const head = new Uint8Array(Math.min(HEAD_BYTES, stat.size));
      await handle.read(head, 0, head.length, 0);
      const plan = await planMatroskaTracksRelocation(head, stat.size, async (offset, length) => {
        const buf = new Uint8Array(length);
        const { bytesRead } = await handle.read(buf, 0, length, offset);
        return buf.subarray(0, bytesRead);
      });
      if (planMemo.size >= MEMO_MAX) planMemo.clear();
      planMemo.set(key, plan);
      return plan ?? [];
    } finally {
      await handle.close();
    }
  } catch {
    return [];
  }
}

/** Applique les patches à un morceau du fichier commençant à `chunkStart` (en place). */
export function applyBytePatches(chunk: Uint8Array, chunkStart: number, patches: BytePatch[]): void {
  const chunkEnd = chunkStart + chunk.length;
  for (const p of patches) {
    const pEnd = p.offset + p.bytes.length;
    if (pEnd <= chunkStart || p.offset >= chunkEnd) continue;
    const from = Math.max(p.offset, chunkStart);
    const to = Math.min(pEnd, chunkEnd);
    chunk.set(p.bytes.subarray(from - p.offset, to - p.offset), from - chunkStart);
  }
}

/** Flux de lecture d'une plage du fichier, patches appliqués au vol. */
export function patchedFileStream(filePath: string, start: number, end: number, patches: BytePatch[]): Readable {
  const source = createReadStream(filePath, { start, end, highWaterMark: 1024 * 1024 });
  const relevant = patches.filter((p) => p.offset <= end && p.offset + p.bytes.length > start);
  if (relevant.length === 0) return source;
  let offset = start;
  const patcher = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      applyBytePatches(chunk, offset, relevant);
      offset += chunk.length;
      callback(null, chunk);
    },
  });
  source.on("error", (error) => patcher.destroy(error));
  patcher.on("close", () => source.destroy());
  return source.pipe(patcher);
}
