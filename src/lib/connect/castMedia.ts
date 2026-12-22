import { randomBytes } from "node:crypto";
import type { BytePatch } from "@/lib/playback/mkvLayout";

/**
 * Liens de lecture pour les écrans réseau (Chromecast, téléviseurs DLNA) :
 * ces appareils vont chercher la vidéo eux-mêmes, sans session Movviz. Chaque
 * lien porte un jeton aléatoire (256 bits) qui ne donne accès qu'à CE fichier,
 * pour quelques heures, et jamais à l'API.
 */

export type CastMediaMode = "direct" | "remux";

export interface CastMedia {
  userId: string;
  path: string;
  mode: CastMediaMode;
  title: string;
  /** Remux : piste audio réencodée en AAC quand l'écran ne sait pas la lire. */
  transcodeAudio: boolean;
  /** Remux : position de la piste audio envoyée (0 = première), voir castAudio.ts. */
  audioTrack?: number;
  /** Fichier tel quel : octets corrigés au vol pour ne montrer que la bonne piste audio. */
  patches?: BytePatch[];
  /** Remux : vidéo recodée en H.264 (écran incompatible avec la source), sinon copiée. */
  video?: CastVideoTranscode | null;
  /** Remux : MPEG-TS pour les téléviseurs LG (DLNA), MP4 fragmenté sinon. */
  container?: "mp4" | "ts";
  durationSec: number | null;
  expiresAt: number;
}

const TTL_MS = 8 * 60 * 60_000;
const MAX = 200;
const holder = globalThis as typeof globalThis & { __movvizCastMedia?: Map<string, CastMedia> };
const media = (holder.__movvizCastMedia ??= new Map<string, CastMedia>());

export const CAST_TOKEN_RE = /^[0-9a-f]{64}$/;

function sweep(now: number) {
  for (const [token, m] of media) if (m.expiresAt <= now) media.delete(token);
  while (media.size >= MAX) {
    const oldest = media.keys().next().value;
    if (oldest === undefined) break;
    media.delete(oldest);
  }
}

export function createCastMedia(entry: Omit<CastMedia, "expiresAt">): string {
  const now = Date.now();
  sweep(now);
  const token = randomBytes(32).toString("hex");
  media.set(token, { ...entry, expiresAt: now + TTL_MS });
  return token;
}

export function getCastMedia(token: string): CastMedia | null {
  if (!CAST_TOKEN_RE.test(token)) return null;
  const m = media.get(token);
  if (!m) return null;
  if (m.expiresAt <= Date.now()) {
    media.delete(token);
    return null;
  }
  return m;
}

export function contentTypeFor(path: string): string {
  const ext = path.toLowerCase().split(".").pop();
  return ext === "mkv" ? "video/x-matroska" : ext === "webm" ? "video/webm" : ext === "mov" ? "video/quicktime" : ext === "avi" ? "video/x-msvideo" : ext === "ts" ? "video/mp2t" : "video/mp4";
}


/** Recodage vidéo pour un écran qui ne lit pas la source telle quelle (H.264 8 bits, SDR). */
export interface CastVideoTranscode {
  width: number;
  toneMap: boolean;
  preset: "veryfast" | "ultrafast";
  /**
   * Source 4K : décodage allégé (sans filtre de boucle) et encodage le plus rapide.
   * Mesuré : sur un NAS sans GPU, c'est le décodage HEVC 4K qui limite (l'encodage
   * 1280 px est presque gratuit) ; la sortie réduite masque la différence d'image.
   */
  fastDecode?: boolean;
  /** Débit vidéo plafonné (Mb/s) : écran hors de chez soi, le flux passe par l'envoi de la box. */
  maxRateMbps?: number;
}

export interface CastProfile {
  video: CastVideoTranscode | null;
  transcodeAudio: boolean;
}

interface SourceInfo {
  videoCodec?: string;
  bitDepth?: number;
  width?: number;
  hdr?: boolean;
  audioCodec?: string;
  /** Réglage HDR/DV → SDR activé ET banc d'essai ≥ 3× temps réel (castToneMapAllowed). */
  toneMapAllowed?: boolean;
}

/**
 * Ce que l'écran Google Cast lit vraiment, d'après son modèle (mDNS « md », SDK
 * Cast « modelName »). Vérifié sur un vrai Google Nest Hub : HEVC et E-AC3 en
 * copie = erreur immédiate, HEVC + AAC = saut à la fin (« terminé » à tort) ;
 * H.264 + AAC en flux fragmenté = lecture correcte. Modèle inconnu : le profil
 * sûr de tout Chromecast (H.264 1080p, AAC).
 */
export function castProfileFor(model: string | null | undefined, src: SourceInfo): CastProfile {
  const m = (model ?? "").toLowerCase();
  // Chromecast avec Google TV, Google TV Streamer, Chromecast Ultra : HEVC, HDR et Dolby Digital.
  const advanced = /google tv|streamer|ultra/.test(m);
  // Écrans connectés Nest Hub / Hub Max : dalle 1024 ou 1280 px de large.
  const maxWidth = /hub/.test(m) ? 1280 : advanced ? 3840 : 1920;
  const codec = (src.videoCodec ?? "").toLowerCase();
  const width = src.width ?? 0;
  const eightBit = !src.bitDepth || src.bitDepth <= 8;
  const codecOk = (codec === "h264" && eightBit) || (advanced && (codec === "hevc" || codec === "h264" || codec === "vp9"));
  const hdrOk = !src.hdr || advanced;
  const video: CastVideoTranscode | null = codecOk && hdrOk && width <= maxWidth
    ? null
    : src.hdr && !advanced && src.toneMapAllowed
      // Conversion HDR→SDR autorisée : 720 px, comme le moteur de lecture (coût du tonemap logiciel).
      ? { width: Math.min(maxWidth, 720, width || 720), toneMap: true, preset: "ultrafast" }
      // Sans conversion autorisée : simple passage en H.264 8 bits (couleurs plus ternes, lecture fluide).
      : { width: Math.min(maxWidth, width || maxWidth), toneMap: false, preset: width > 1920 ? "ultrafast" : "veryfast" };
  if (video && width > 1920) video.fastDecode = true;
  const audio = (src.audioCodec ?? "aac").toLowerCase();
  const audioOk = ["aac", "mp3", "opus", "vorbis", "flac"].includes(audio) || (advanced && (audio === "ac3" || audio === "eac3"));
  return { video, transcodeAudio: !audioOk };
}

/**
 * Arguments ffmpeg du flux continu (MP4 fragmenté, ou MPEG-TS) servi à un écran (« ?t= » secondes de départ).
 *
 * Synchronisation son/image à la reprise : une vidéo copiée repart de l'image clé qui
 * précède la position, alors qu'un son réencodé démarre pile à la position. Le son
 * manquant devient un premier échantillon de plusieurs secondes, que le lecteur de
 * l'écran saute : son en avance de tout cet écart. Les deux pistes partent donc
 * toujours du même point : l'image clé si la vidéo est copiée (-noaccurate_seek), la
 * position exacte si elle est recodée (le son est alors recodé aussi, jamais copié).
 *
 * Son réencodé : continu du premier au dernier échantillon (trous de la source comblés
 * par du silence), et 0,1 s de silence placé AVANT le début. Sans lui, le retard des
 * images B laisse un trou de 60 ms à l'ouverture, que certains lecteurs sautent aussi.
 */
export function remuxArgs(path: string, startSec: number, media: Pick<CastMedia, "transcodeAudio" | "video" | "container" | "audioTrack">): string[] {
  const v = media.video ?? null;
  const transcodeAudio = media.transcodeAudio || (!!v && startSec > 0);
  // Copie en cours de film : l'image clé est avant 0, le son garde son propre départ.
  const fromZero = !!v || startSec <= 0;
  const audioSync = `aresample=async=1:min_hard_comp=0.02${fromZero ? ":first_pts=0" : ""},adelay=100:all=1,asetpts=${fromZero ? "" : "STARTPTS+"}N/SR/TB-0.1/TB`;
  const filters = v ? [`scale=min(${v.width}\\,iw):-2${v.fastDecode ? ":flags=fast_bilinear" : ""}`,...(v.toneMap ? ["zscale=t=linear:npl=100", "format=gbrpf32le", "zscale=p=bt709", "tonemap=tonemap=hable:desat=0", "zscale=t=bt709:m=bt709:r=tv"] : []), "format=yuv420p"] : [];
  return [
    "-hide_banner", "-loglevel", "error", "-nostdin",
    ...(v?.fastDecode ? ["-skip_loop_filter", "all"] : []),
    ...(startSec > 0 ? [...(v ? [] : ["-noaccurate_seek"]), "-ss", startSec.toFixed(2)] : []),
    "-i", path,
    "-map", "0:v:0", "-map", `0:a:${media.audioTrack ?? 0}?`,
    ...(v
      ? ["-c:v", "libx264", "-preset", v.preset, "-crf", "23", "-profile:v", "high", "-level:v", "4.1", "-vf", filters.join(","), "-g", "48", "-keyint_min", "48", "-sc_threshold", "0",
        // Horodatage fin : sinon la première image est arrondie à la cadence (12 ms de décalage mesurés).
        "-enc_time_base:v", "1:90000",
        ...(v.maxRateMbps ? ["-maxrate", `${v.maxRateMbps}M`, "-bufsize", `${v.maxRateMbps * 2}M`] : [])]
      : ["-c:v", "copy"]),
    ...(transcodeAudio ? ["-af", audioSync, "-c:a", "aac", "-b:a", "256k", "-ac", "2"] : ["-c:a", "copy"]),
    "-sn", "-dn",
    ...(media.container === "ts"
      ? ["-f", "mpegts", "pipe:1"]
      // Dolby Digital copié : l'en-tête MP4 attend le premier paquet audio (delay_moov), sinon ffmpeg
      // s'arrête aussitôt ; sans liste de montage, pour garder des horodatages qui partent de zéro.
      : ["-movflags", `frag_keyframe+empty_moov+default_base_moof${transcodeAudio ? "" : "+delay_moov"}`, ...(transcodeAudio ? [] : ["-use_editlist", "0"]), "-f", "mp4", "pipe:1"]),
  ];
}
