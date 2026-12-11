import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { resolveEpisodePlayback } from "@/lib/playback/sourceResolver";
import { isFfprobeEnabled } from "@/lib/settings/ffprobe";
import { getLocalStreamInfo } from "@/lib/playback/localStreamInfo";
import { mkvNeedsRemuxForLinearDemuxer } from "@/lib/playback/mkvLayout";
import { getSeries } from "@/lib/library/store";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ seriesId: string; seasonNumber: string; episodeNumber: string }> };

export async function GET(req: NextRequest, context: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { seriesId, seasonNumber: rawSeason, episodeNumber: rawEpisode } = await context.params;
  const seasonNumber = Number(rawSeason), episodeNumber = Number(rawEpisode);
  if (!Number.isInteger(seasonNumber) || !Number.isInteger(episodeNumber)) {
    return NextResponse.json({ error: "invalid_episode" }, { status: 400 });
  }
  const resolved = resolveEpisodePlayback(seriesId, seasonNumber, episodeNumber);
  if (!resolved.ok) return NextResponse.json({ error: resolved.code }, { status: 404 });
  let size: number | null = null;
  if (resolved.value.path) {
    try { size = fs.statSync(resolved.value.path).size; } catch { /* stream route reports availability */ }
  }
  const seriesTmdbId = getSeries(seriesId)?.tmdbId;
  const episodeMediaId = `${seriesId}:s${seasonNumber}e${episodeNumber}`;
  // Même identifiant que /api/playback/prepare : la sonde ffprobe (déjà en
  // cache) fournit les pistes quand Plex n'a pas encore scanné le fichier.
  const preferLocalMetadata = req.nextUrl.searchParams.get("metadata") === "local";
  const probe = preferLocalMetadata || isFfprobeEnabled();
  const streamInfo = await getLocalStreamInfo(
    resolved.value.plexRatingKey, user.id,
    probe ? episodeMediaId : undefined,
    probe ? resolved.value.path ?? undefined : undefined,
    episodeMediaId,
    // Repères de saut d'une source externe (réglage Métadonnées) — sans TMDb id, rien à demander.
    seriesTmdbId ? { key: episodeMediaId, api: { kind: "episode", tmdbId: seriesTmdbId, season: seasonNumber, episode: episodeNumber } } : undefined,
    preferLocalMetadata,
  );
  return NextResponse.json({
    seriesId, seasonNumber, episodeNumber,
    movvizId: resolved.value.movvizId,
    source: resolved.value.source,
    playable: resolved.value.source === "movviz" ? size != null : Boolean(resolved.value.plexRatingKey),
    plexRatingKey: resolved.value.plexRatingKey,
    size,
    // Markers are looked up under the Plex rating key and the Movviz id
    // (`seriesId:sXeY`), merged across sources.
    ...streamInfo,
    // MKV aux pistes écrites après les données : illisible en lecture directe
    // par Media3 (écran noir), les clients Android passent par le remux.
    containerNeedsRemux: await mkvNeedsRemuxForLinearDemuxer(resolved.value.path),
  }, { headers: { "cache-control": "private, no-store" } });
}
