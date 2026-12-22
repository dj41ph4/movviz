import fs from "node:fs/promises";
import { findTrackForLocale } from "@/lib/library/detectLanguage";
import { applyBytePatches, matroskaServePatches, readVint, type BytePatch } from "@/lib/playback/mkvLayout";
import { loadUserPrefs } from "@/lib/userPrefs/store";

/**
 * Piste audio envoyée à un écran (« Lire sur… ») : la même que celle que
 * l'appareil qui envoie ferait entendre. Une piste choisie à la main dans le
 * lecteur passe avant tout ; sinon la langue audio du compte (à défaut celle du
 * profil), puis la piste par défaut du fichier. Rend une position parmi les
 * pistes audio, comme partout ailleurs dans le lecteur.
 */
export function pickCastAudioTrack(
  tracks: readonly { language?: string; default?: boolean }[],
  language: string,
  chosen?: number,
): number {
  if (chosen !== undefined && chosen >= 0 && chosen < tracks.length) return chosen;
  const wanted = findTrackForLocale([...tracks], language);
  if (wanted) return tracks.indexOf(wanted);
  return Math.max(0, tracks.findIndex((t) => t.default));
}

export function accountAudioLanguage(userId: string): string {
  const prefs = loadUserPrefs(userId);
  const preferred = prefs.preferredAudioLanguage;
  return preferred && preferred !== "auto" ? preferred : prefs.locale ?? "fr";
}

/* ------------------------------------------------------------------------ *
 * Fichier servi tel quel à un téléviseur DLNA : c'est lui qui choisit la piste
 * audio (souvent la première, ou celle de sa propre langue). On ne lui montre
 * donc que la bonne : dans les octets servis, les autres deviennent une boîte
 * « free » (MP4) ou une piste de type « contrôle », que les lecteurs ignorent
 * (Matroska). Effacer la piste d'un Matroska ne va pas : ses paquets deviennent
 * orphelins et ffmpeg perd presque toute l'image. Aucune taille ne change : sauts, plages
 * d'octets et qualité d'origine restent identiques, le fichier n'est pas touché.
 * ------------------------------------------------------------------------ */

type ReadAt = (offset: number, length: number) => Promise<Uint8Array>;

const TRACKS_ID = 0x1654ae6b;
const CLUSTER_ID = 0x1f43b675;
const TRACK_TYPE_AUDIO = 2;
const TRACK_TYPE_CONTROL = 0x20;
const MAX_HEADER_BYTES = 64 * 1024 * 1024;

function elementsOf(buf: Uint8Array, from: number, to: number) {
  const out: { id: number; offset: number; data: number; end: number }[] = [];
  let pos = from;
  while (pos < to) {
    const id = readVint(buf, pos, true);
    const size = id && readVint(buf, pos + id.length, false);
    if (!id || !size || size.unknown) return null;
    const data = pos + id.length + size.length;
    if (data + size.value > to) return null;
    out.push({ id: id.value, offset: pos, data, end: data + size.value });
    pos = data + size.value;
  }
  return out;
}

async function planMatroska(readAt: ReadAt, fileSize: number, keep: number, count: number): Promise<BytePatch[] | null> {
  let pos = 0;
  let inSegment = false;
  while (pos < fileSize) {
    const head = await readAt(pos, Math.min(16, fileSize - pos));
    const id = readVint(head, 0, true);
    const size = id && readVint(head, id.length, false);
    if (!id || !size) return null;
    const data = pos + id.length + size.length;
    if (!inSegment && id.value === 0x18538067) { inSegment = true; pos = data; continue; }
    if (id.value === CLUSTER_ID || size.unknown) return null;
    if (!inSegment || id.value !== TRACKS_ID) { pos = data + size.value; continue; }
    if (size.value > MAX_HEADER_BYTES) return null;

    const buf = await readAt(data, size.value);
    const entries = buf.length === size.value ? elementsOf(buf, 0, buf.length) : null;
    if (!entries) return null;
    const patches: BytePatch[] = [];
    let audio = -1;
    for (const e of entries) {
      // Somme de contrôle de la liste : elle ne correspondrait plus.
      if (e.id === 0xbf) patches.push({ offset: data + e.offset, bytes: Uint8Array.of(0xec) });
      if (e.id !== 0xae) continue;
      const fields = elementsOf(buf, e.data, e.end);
      if (!fields) return null;
      const type = fields.find((f) => f.id === 0x83);
      if (!type || buf[type.end - 1] !== TRACK_TYPE_AUDIO) continue;
      if (++audio !== keep) { patches.push({ offset: data + type.end - 1, bytes: Uint8Array.of(TRACK_TYPE_CONTROL) }); continue; }
      // Piste gardée : activée et par défaut.
      for (const f of fields) {
        if ((f.id === 0x88 || f.id === 0xb9) && f.end - f.data === 1 && buf[f.data] === 0) patches.push({ offset: data + f.data, bytes: Uint8Array.of(1) });
      }
    }
    return audio + 1 === count ? patches : null;
  }
  return null;
}

function boxesOf(buf: Uint8Array, from: number, to: number) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const out: { type: string; offset: number; data: number; end: number }[] = [];
  let pos = from;
  while (pos + 8 <= to) {
    let size = view.getUint32(pos);
    let header = 8;
    if (size === 1) {
      if (pos + 16 > to) return null;
      size = Number(view.getBigUint64(pos + 8));
      header = 16;
    }
    if (size === 0) size = to - pos;
    if (size < header || pos + size > to) return null;
    out.push({ type: String.fromCharCode(...buf.subarray(pos + 4, pos + 8)), offset: pos, data: pos + header, end: pos + size });
    pos += size;
  }
  return out;
}

const FREE = Uint8Array.from([0x66, 0x72, 0x65, 0x65]);

async function planMp4(readAt: ReadAt, fileSize: number, keep: number, count: number): Promise<BytePatch[] | null> {
  let pos = 0;
  while (pos + 8 <= fileSize) {
    const head = await readAt(pos, Math.min(16, fileSize - pos));
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
    let size = view.getUint32(0);
    if (size === 1) { if (head.length < 16) return null; size = Number(view.getBigUint64(8)); }
    if (size === 0) size = fileSize - pos;
    if (size < 8 || pos + size > fileSize) return null;
    if (String.fromCharCode(...head.subarray(4, 8)) !== "moov") { pos += size; continue; }
    if (size > MAX_HEADER_BYTES) return null;

    const buf = await readAt(pos, size);
    const moov = buf.length === size ? boxesOf(buf, 0, size)?.[0] : null;
    const traks = moov && boxesOf(buf, moov.data, moov.end)?.filter((b) => b.type === "trak");
    if (!traks) return null;
    const patches: BytePatch[] = [];
    let audio = -1;
    for (const trak of traks) {
      const inner = boxesOf(buf, trak.data, trak.end);
      const mdia = inner?.find((b) => b.type === "mdia");
      const hdlr = mdia && boxesOf(buf, mdia.data, mdia.end)?.find((b) => b.type === "hdlr");
      if (!inner || !hdlr) return null;
      if (String.fromCharCode(...buf.subarray(hdlr.data + 8, hdlr.data + 12)) !== "soun") continue;
      if (++audio !== keep) { patches.push({ offset: pos + trak.offset + 4, bytes: FREE }); continue; }
      // Les pistes secondaires d'un MP4 sont souvent marquées « désactivées » : celle-ci doit jouer.
      const tkhd = inner.find((b) => b.type === "tkhd");
      if (tkhd) patches.push({ offset: pos + tkhd.data + 3, bytes: Uint8Array.of(buf[tkhd.data + 3] | 1) });
    }
    return audio + 1 === count ? patches : null;
  }
  return null;
}

/**
 * Octets à corriger pour ne laisser voir que la piste audio `keep` (sur `count`).
 * [] : rien à faire. Null : impossible sur ce fichier (AVI, TS, structure inhabituelle).
 */
export async function singleAudioPatches(path: string, keep: number, count: number): Promise<BytePatch[] | null> {
  if (count < 2) return [];
  const mkv = /\.(mkv|webm)$/i.test(path);
  if (!mkv && !/\.(mp4|m4v|mov)$/i.test(path)) return null;
  try {
    // MKV aux pistes écrites en fin de fichier : on part de la version déjà remise dans l'ordre.
    const base = mkv ? await matroskaServePatches(path) : [];
    const handle = await fs.open(path, "r");
    try {
      const { size } = await handle.stat();
      const readAt: ReadAt = async (offset, length) => {
        const buf = new Uint8Array(length);
        const { bytesRead } = await handle.read(buf, 0, length, offset);
        const out = buf.subarray(0, bytesRead);
        applyBytePatches(out, offset, base);
        return out;
      };
      const plan = await (mkv ? planMatroska : planMp4)(readAt, size, keep, count);
      return plan && [...base, ...plan];
    } finally {
      await handle.close();
    }
  } catch {
    return null;
  }
}
