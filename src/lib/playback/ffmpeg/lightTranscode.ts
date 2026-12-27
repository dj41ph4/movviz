import { detectServerCapabilities } from "@/lib/playback/engine/serverCapabilities.detect";
import type { ServerPlaybackCapabilities } from "@/lib/playback/engine/serverCapabilities";

/**
 * Transcodage vidéo allégé par le ffmpeg de Movviz (qualité « leger » de
 * remuxSession.ts), pour un appareil qui ne lit pas la vidéo d'origine.
 *
 * Sert la 4K, le HDR et le Dolby Vision (profil 5 compris), réduits en 720p.
 *
 * Annoncé seulement si ce ffmpeg possède libx264 (absent des paquets LGPL) et
 * si le serveur n'a pas de puce vidéo : avec une puce, Plex fait mieux que le
 * processeur.
 */
export function canLightTranscode(caps: Pick<ServerPlaybackCapabilities, "videoEncoders" | "hardwareAcceleration">): boolean {
  const hw = caps.hardwareAcceleration;
  return caps.videoEncoders.includes("libx264") && !hw.nvenc && !hw.qsv && !hw.vaapi && !hw.amf && !hw.videotoolbox;
}

// Sur globalThis : le démarrage du serveur et les routes sont des bundles séparés.
const g = globalThis as typeof globalThis & { __movvizLightTranscode?: { ready: boolean | null } };

/** Réponse immédiate : la première question lance la détection sans l'attendre. */
export function lightTranscodeReady(): boolean {
  if (!g.__movvizLightTranscode) {
    const state = (g.__movvizLightTranscode = { ready: null as boolean | null });
    detectServerCapabilities()
      .then((caps) => { state.ready = canLightTranscode(caps); })
      .catch(() => { g.__movvizLightTranscode = undefined; });
  }
  return g.__movvizLightTranscode?.ready === true;
}
