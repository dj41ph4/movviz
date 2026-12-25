/**
 * Versions d'un même titre dans Plex (`Media[]`) : la première est toujours la
 * version lue. Les autres servent de relais quand l'appareil ne tient pas la
 * première (4K x265 10 bits sur une tablette dont la puce s'arrête au 8 bits) :
 * lire une version 1080p déjà présente évite un transcodage.
 */
export interface PlexStreamLike {
  id?: number;
  streamType?: number;
  codec?: string;
  language?: string;
  languageTag?: string;
  channels?: number;
  title?: string;
  profile?: string;
  bitDepth?: number;
  selected?: boolean;
}

export interface PlexMediaLike {
  id?: number;
  duration?: number;
  width?: number;
  height?: number;
  container?: string;
  videoCodec?: string;
  Part?: Array<{ id?: number; key?: string; duration?: number; Stream?: PlexStreamLike[] }>;
}

const MAX_DURATION_GAP_MS = 2_000;

/** Version demandée par son identifiant Plex. Sans identifiant : la première,
 *  comme toujours. Identifiant inconnu : null, jamais une autre version. */
export function pickPlexMedia<T extends PlexMediaLike>(mediaList: T[] | undefined, mediaId: string | null | undefined): T | null {
  if (!mediaList?.length) return null;
  if (!mediaId) return mediaList[0];
  return mediaList.find((m) => m.id != null && String(m.id) === mediaId) ?? null;
}

/** Meilleure version de 1080p ou moins, quand la première dépasse le 1080p.
 *  Même durée obligatoire : un autre montage ferait reprendre au mauvais endroit. */
export function lighterPlexMedia<T extends PlexMediaLike>(mediaList: T[] | undefined, titleDurationMs?: number | null): T | null {
  const main = mediaList?.[0];
  if (!main || !mediaList || mediaList.length < 2) return null;
  if (Math.max(main.width ?? 0, main.height ?? 0) <= 1920) return null;
  const mainDuration = main.duration ?? titleDurationMs ?? 0;
  if (!mainDuration) return null;
  const candidates = mediaList.slice(1).filter((m) => {
    if (m.id == null || m.Part?.length !== 1) return false;
    const w = m.width ?? 0;
    const h = m.height ?? 0;
    if (!w || !h || Math.max(w, h) > 1920 || Math.min(w, h) > 1088) return false;
    if (!m.duration || Math.abs(m.duration - mainDuration) > MAX_DURATION_GAP_MS) return false;
    const video = m.Part[0].Stream?.find((s) => s.streamType === 1);
    const codec = (video?.codec ?? m.videoCodec ?? "").toLowerCase();
    if (/hevc|h265/.test(codec)) return true;
    // Le h264 10 bits n'est lu par presque aucune puce : ce ne serait pas un relais.
    return /h264|avc/.test(codec) && (video?.bitDepth ?? 8) <= 8;
  });
  candidates.sort((a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0));
  return candidates[0] ?? null;
}
