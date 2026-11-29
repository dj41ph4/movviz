import fs from "node:fs/promises";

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

function readVint(buf: Uint8Array, pos: number, keepMarker: boolean): Vint | null {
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

/** True when a local Matroska file needs a remux to be readable by Media3. */
export async function mkvNeedsRemuxForLinearDemuxer(filePath: string | null | undefined): Promise<boolean> {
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
