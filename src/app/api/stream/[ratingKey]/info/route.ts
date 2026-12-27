import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { loadPlexConfig } from "@/lib/plex/store";
import { safePlexUrl } from "@/lib/plex/safeUrl";
import { plexClientHeaders } from "@/lib/player/plexStream";
import { lighterPlexMedia, type PlexMediaLike } from "@/lib/player/plexMedia";
import { isFfmpegAvailable } from "@/lib/playback/ffmpeg/remuxSession";
import { isSubtitleToTextCodec } from "@/lib/playback/plexSource";
import { lightTranscodeReady } from "@/lib/playback/ffmpeg/lightTranscode";
import { getPlaybackMarkers } from "@/lib/playback/markers/store";
import { getCreditsDetection } from "@/lib/playback/creditsDetection";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ ratingKey: string }> };

/** Resolve CORS origin from the referer (preferred) then the Origin header, else "null". */
function corsOrigin(req: NextRequest): string {
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const u = new URL(referer);
      return `${u.protocol}//${u.host}`;
    } catch {
      /* fallthrough */
    }
  }
  return req.headers.get("origin") || "null";
}

export async function GET(req: NextRequest, context: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { ratingKey } = await context.params;

  const cfg = loadPlexConfig();
  if (!cfg.hostname || !cfg.adminToken) {
    return NextResponse.json({ error: "plex_not_configured" }, { status: 400 });
  }

  const base = safePlexUrl(`${cfg.useSsl ? "https" : "http"}://${cfg.hostname}:${cfg.port}`);
  if (!base) return NextResponse.json({ error: "invalid_plex_url" }, { status: 500 });
  const token = cfg.adminToken;
  const clientId = `movviz-${user.id}`;
  const headers = plexClientHeaders(token, clientId);

  try {
    const metaUrl = `${base}/library/metadata/${ratingKey}`;
    const metaRes = await fetch(metaUrl, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!metaRes.ok) {
      const body = await metaRes.text().catch(() => "");
      console.error("[stream info] metadata fetch failed", ratingKey, metaRes.status, body.slice(0, 500));
      return NextResponse.json({ error: "metadata_fetch_failed" }, { status: 502 });
    }

    const data = await metaRes.json();
    const metadata = data?.MediaContainer?.Metadata?.[0];
    const media = metadata?.Media?.[0];
    const part = media?.Part?.[0];

    const streams: Array<Record<string, unknown>> = Array.isArray(part?.Stream) ? part.Stream : [];

    const videoCodec: string | null =
      (streams.find((s) => s.streamType === 1) as { codec?: string } | undefined)?.codec ?? null;
    const audioCodec: string | null =
      (streams.find((s) => s.streamType === 2) as { codec?: string } | undefined)?.codec ?? null;

    // Audio + subtitle stream lists for the player menu (#5)
    const audioTracks = (list: Array<Record<string, unknown>>) => list
      .filter((s) => s.streamType === 2)
      .map((s) => ({
        id: String(s.id ?? ""),
        codec: String(s.codec ?? ""),
        language: String(s.language ?? s.languageTag ?? ""),
        channels: Number(s.channels ?? 0),
        // Plex ne connaît que « ma » (DTS-HD MA) : ni DTS:X ni Atmos (le titre de la piste peut les porter).
        profile: String(s.profile ?? ""),
        title: String(s.title ?? ""),
        selected: Boolean(s.selected),
      }));
    const audioStreams = audioTracks(streams);
    // Version 1080p du même titre, proposée en relais aux appareils qui ne tiennent pas la 4K.
    const lighter = lighterPlexMedia(metadata?.Media as PlexMediaLike[] | undefined, metadata?.duration);
    const alternative = lighter
      ? {
          mediaId: String(lighter.id),
          height: lighter.height ?? null,
          videoCodec: lighter.videoCodec ?? null,
          audioStreams: audioTracks((lighter.Part?.[0]?.Stream ?? []) as Array<Record<string, unknown>>),
        }
      : null;
    const subtitleStreams = streams
      .filter((s) => s.streamType === 3)
      .map((s) => ({
        id: String(s.id ?? ""),
        codec: String(s.codec ?? ""),
        language: String(s.language ?? s.languageTag ?? ""),
        title: String(s.title ?? ""),
        forced: Boolean(s.forced),
        toTextConvertible: isSubtitleToTextCodec(String(s.codec ?? "")),
        selected: Boolean(s.selected),
      }));

    // FFmpeg remux : disponibilité vérifiée une fois côté serveur, jamais
    // supposée côté client — l'orchestrateur ne route vers ce moteur que si
    // ce champ est true.
    const ffmpegAvailable = await isFfmpegAvailable().catch(() => false);

    // Markers intro/credits depuis le STORE LOCAL Movviz — ZÉRO requête
    // Plex ici : la lecture n'attend jamais la synchro, un store vide ou
    // indisponible renvoie [] et le player se comporte exactement comme
    // avant (feature invisible quand inutile).
    let markers: ReturnType<typeof getPlaybackMarkers> = [];
    try {
      markers = getPlaybackMarkers(ratingKey);
    } catch {
      markers = [];
    }

    return NextResponse.json(
      {
        videoCodec,
        audioCodec,
        container: media?.container ?? null,
        height: Number(media?.videoResolution ?? media?.height ?? 0) || null,
        audioStreams,
        subtitleStreams,
        ffmpegAvailable,
        // Transcodage vidéo allégé par le ffmpeg de Movviz (playback-ffmpeg?quality=leger).
        lightTranscode: lightTranscodeReady() && ffmpegAvailable,
        alternative,
        // Durée réelle Plex (ms) — le moteur ffmpeg pipe un MP4 fragmenté
        // (`empty_moov`), le <video> natif ne connaît donc jamais la durée
        // totale à l'avance et son `.duration` reste bloqué sur la fenêtre
        // déjà reçue (confirmé en direct : "0:02" figé). Le lecteur préfère
        // cette valeur pour cette leg précisément.
        durationMs: typeof metadata?.duration === "number" ? metadata.duration : null,
        markers,
        // Début du générique repéré dans le fichier par Movviz (films et épisodes sans repère) : null tant que non analysé.
        creditsDetection: (() => { const d = getCreditsDetection(ratingKey); return d ? { creditsStartMs: d.creditsStartMs, durationMs: d.durationMs, analyzedAt: d.analyzedAt } : null; })(),
      },
      {
        headers: {
          "cache-control": "private, no-store",
          "access-control-allow-origin": corsOrigin(req),
          "access-control-allow-credentials": "true",
        },
      }
    );
  } catch (e) {
    console.error("[stream info] error", ratingKey, e);
    return NextResponse.json({ error: "metadata_fetch_failed" }, { status: 500 });
  }
}