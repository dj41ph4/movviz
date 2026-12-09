import { getMovie, getSeries } from "@/lib/library/store";
import { ReplacementRefused } from "@/lib/library/replacementRetry";
import { NextRequest, NextResponse } from "next/server";
import { getEngineToken } from "@/lib/engine/token";
import { safeEqual } from "@/lib/auth/rateLimit";
import fsp from "node:fs/promises";
import { decodeLibraryRef } from "@/lib/library/types";
import { applyImportedFiles, type ImportedFile } from "@/lib/library/applyImportedFiles";
import { alreadyAppliedEpisodeImport, alreadyAppliedImport, alreadyAppliedMovieImport } from "@/lib/library/importRetry";

export const dynamic = "force-dynamic";

/**
 * Called by the download engine once a monitored title's files have been
 * renamed and moved into the library folder. This is the step that actually
 * makes a completed grab show up as "available" instead of vanishing into an
 * anonymous folder on disk.
 */

/**
 * Vérification post-import (mission 1f) : ne jamais marquer "available" un
 * fichier qui n'existe pas à destination. Le moteur réessaie le callback
 * (~15 s, voir AbstractBackend.tick) tant que la réponse n'est pas 2xx —
 * renvoyer une erreur ici laisse donc le retry idempotent se charger du cas
 * où le déplacement n'est pas encore visible (latence réseau/stockage),
 * tandis qu'un état "available" posé trop tôt resterait faux à vie.
 */
async function missingDestinationFiles(files: ImportedFile[]): Promise<string[]> {
  const missing: string[] = [];
  for (const f of files) {
    if (!f.path) continue;
    try {
      await fsp.access(f.path);
    } catch {
      missing.push(f.path);
    }
  }
  return missing;
}

export async function POST(req: NextRequest) {
  if (!safeEqual(req.headers.get("x-movviz-token"), getEngineToken())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const ref = decodeLibraryRef(String(body.libraryRef ?? ""));
  const files: ImportedFile[] = Array.isArray(body.files) ? body.files : [];
  const infoHash: string | undefined = typeof body.infoHash === "string" ? body.infoHash : undefined;
  if (!ref) {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }
  // An empty files array is a legitimate call, not a malformed one — the
  // engine now also notifies when a season/series pack downloaded fully but
  // matched none of its targeted episodes (release genuinely doesn't
  // contain them, e.g. a mismatched season-numbering scheme). applyImportedFiles
  // handles files=[] correctly: every episode still claiming this infoHash
  // gets released back to "missing" via releaseIfOrphaned instead of
  // staying stuck on "downloading" forever.

  // Post-import verification — refuse to mark anything available whose file
  // isn't actually at its reported destination. A non-2xx makes the engine
  // keep retrying the callback, so this heals itself when the files show up.
  // Rejeu d'un import déjà entièrement appliqué (réponse perdue, redémarrage
  // du moteur) : acquitter sans rien retoucher — voir alreadyAppliedImport.
  const replay = await alreadyAppliedImport(ref, files, infoHash);
  if (replay) return NextResponse.json({ ok: true, updated: ref.kind, alreadyApplied: true, seedPaths: replay });
  if (ref.kind === "movie" && infoHash && files.length === 1 && await alreadyAppliedMovieImport(ref.movieId, infoHash, files[0])) {
    const file = getMovie(ref.movieId)?.file;
    return NextResponse.json({ ok: true, updated: "movie", id: ref.movieId, alreadyApplied: true, seedPaths: [{ from: files[0].path, to: file?.diskPath ?? file?.path }] });
  }
  const missing = await missingDestinationFiles(files);
  if (missing.length > 0) {
    // Un callback HTTP peut avoir réussi côté Movviz puis perdre sa réponse.
    // L'import a alors renommé le chemin envoyé par le moteur : acquitter
    // ce rejeu uniquement si le même torrent a bien installé cet épisode.
    if (ref.kind === "episode" && infoHash && files.length === 1) {
      if (await alreadyAppliedEpisodeImport(ref.seriesId, ref.season, ref.episode, infoHash, files[0])) {
        const file = getSeries(ref.seriesId)?.seasons.find(s => s.seasonNumber === ref.season)?.episodes.find(ep => ep.episodeNumber === ref.episode)?.file;
        return NextResponse.json({ ok: true, updated: "episode", id: ref.seriesId, alreadyApplied: true, seedPaths: [{ from: files[0].path, to: file?.diskPath ?? file?.path }] });
      }
    }
    const refId = "movieId" in ref ? ref.movieId : ref.seriesId;
    console.error(`[import] ${missing.length} fichier(s) introuvable(s) à destination — callback retenté par le moteur (${ref.kind}:${refId})`);
    if (ref.kind !== "movie" || !getMovie(ref.movieId)?.file) return NextResponse.json({ error: "destination_missing", count: missing.length }, { status: 503 });
  }

  // Shared implementation — the recover-downloads fallback import goes
  // through the exact same code so both paths produce identical state.
  let result;
  try { result = await applyImportedFiles(ref, files, infoHash); }
  catch (error) {
    if (error instanceof ReplacementRefused) return NextResponse.json({ error: "replacement_refused", replacementFailure: error.failure }, { status: 409 });
    throw error;
  }
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.error === "movie not found" || result.error === "series not found" ? 404 : 500 });
  }
  return NextResponse.json({ ...result });
}
