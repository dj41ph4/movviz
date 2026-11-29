import { NextRequest, NextResponse } from "next/server";
import { engineSeriesTitle } from "@/lib/library/seriesFolderTitle";
import { ENGINE_BASE, engineHeaders } from "@/lib/engine/server";
import { buildGrabPayload } from "@/lib/indexers/grabPayload";
import { decodeLibraryRef, encodeLibraryRef } from "@/lib/library/types";
import { getMovie, updateMovie, getSeries, updateSeries } from "@/lib/library/store";
import { logActivityV2, createReleaseRef, createDownloadRef } from "@/lib/activity/v2/store";
import { requireUser } from "@/lib/auth/guard";
import { markPendingVersionIntent } from "@/lib/library/pendingVersionIntent";
import { markManualGrab } from "@/lib/library/manualGrab";
import { isBlockedRelease } from "@/lib/library/blockedReleases";
import { parseRelease } from "@/lib/naming/parser";
import { BLEACH_TMDB_ID, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";
import { bleachReleaseSource, bleachReleaseTargets, isBleachSequelTitle } from "@/lib/library/bleachRelease";
import { prepareBleachGrab, markBleachGrabTargets } from "@/lib/library/bleachEngine";
import { parseBleachSeriesPart, bleachEpisodeInScope } from "@/lib/library/bleachScope";
import { withEpisodeTitles, withFanVersionTarget } from "@/lib/library/episodeTargetTitles";
import { isFankaiId } from "@/lib/metadata/fankaiWikitext";
import { isCompleteSeriesPackTitle } from "@/lib/library/autoGrabSeries";
import { linkFankaiRelease } from "@/lib/library/fankaiGrab";

export const dynamic = "force-dynamic";

/**
 * Apply "downloading" to the episodes claimed by a grab in ONE pass and ONE
 * updateSeries call. The pre-review version called setEpisodeStatus() per
 * episode, each rebuilding the whole seasons array from the same stale
 * snapshot — with the async-coalesced writes only the LAST episode kept
 * "downloading" and every other claimed episode silently reverted to
 * "missing" (wanted re-grabs, import misattribution). See setEpisodesStatus
 * in autoGrabSeries.ts for the same lesson.
 */
function applyDownloadingStatus(libraryRefStr: string, infoHash: string, replacingInfoHash?: string | null, bleachSource?: { seasonNumber: number; episodeNumber: number } | null) {
  const ref = decodeLibraryRef(libraryRefStr);
  if (!ref) return;
  const eligible = (ep: { status: string; activeInfoHash: string | null }) =>
    ep.status === "missing" || (!!replacingInfoHash && ep.activeInfoHash === replacingInfoHash);
  if (ref.kind === "movie") {
    const movie = getMovie(ref.movieId);
    if (movie) updateMovie(ref.movieId, { status: movie.file ? "available" : "downloading", activeInfoHash: infoHash });
    return;
  }
  const series = getSeries(ref.seriesId);
  if (!series) return;

  const seasonNumbers = ref.kind === "series"
    ? series.seasons.map((s) => s.seasonNumber)
    : ref.kind === "season"
      ? [ref.season]
      : [ref.season];

  const seasons = series.seasons.map((s) => {
    if (!seasonNumbers.includes(s.seasonNumber)) return s;
    const episodes = s.episodes.map((e) => {
      if (ref.kind === "episode" && e.episodeNumber !== ref.episode) return e;
      if (e.monitored && eligible(e)) {
        return { ...e, status: "downloading" as const, activeInfoHash: infoHash, activeReleaseEpisode: bleachSource ?? undefined };
      }
      return e;
    });
    return { ...s, episodes };
  });
  updateSeries(series.id, { seasons });
}

/**
 * Grab a release from Search: hand it to the download engine. A .torrent/nzb
 * URL is fetched server-side (with the indexer's credentials, when it's
 * protected by a login) and forwarded as base64 so the engine never has to
 * reach out to the indexer itself. When called with a libraryRef (manual
 * pick from a library card instead of the free-text Search page), the grab
 * is tied back to that movie/season/episode exactly like an automatic grab.
 */
export async function POST(req: NextRequest) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json();
  let libraryRef = typeof body.libraryRef === "string" ? body.libraryRef : null;
  let decodedRef = libraryRef ? decodeLibraryRef(libraryRef) : null;
  let linkedSeries = decodedRef && decodedRef.kind !== "movie" ? getSeries(decodedRef.seriesId) : null;
  // A Fan-Kai version picked from any search (its series' fiche, the free
  // Search page) is tied to that version's own fiche, added when missing.
  const fankaiLink = typeof body.releaseTitle === "string" && decodedRef?.kind !== "movie"
    ? await linkFankaiRelease(body.releaseTitle, linkedSeries).catch(() => null)
    : null;
  if (fankaiLink) {
    decodedRef = fankaiLink.ref;
    libraryRef = encodeLibraryRef(fankaiLink.ref);
    linkedSeries = fankaiLink.series;
    body.seriesPart = undefined;
    body.bleachPart = undefined;
  }
  const seriesPart = parseBleachSeriesPart(body.seriesPart);
  const bleachPart = body.bleachPart == null ? undefined : Number(body.bleachPart);
  if ((body.seriesPart != null && !seriesPart) || (bleachPart != null && (!Number.isInteger(bleachPart) || bleachPart < 1 || bleachPart > 4)) || ((seriesPart || bleachPart) && linkedSeries?.tmdbId !== BLEACH_TMDB_ID)) return NextResponse.json({ error: "invalid_series_part" }, { status: 400 });
  if (linkedSeries && needsBleachRepair(linkedSeries)) return NextResponse.json({ error: "bleach_repair_required" }, { status: 409 });

  // The libraryRef (when present) is the source of truth for what this grab
  // actually is — it's what determines the download's destination folder, so
  // it must win over a client-supplied category rather than being defaulted.
  const category = decodedRef ? (decodedRef.kind === "movie" ? "movie" : "series") : body.category;
  if (category !== "movie" && category !== "series") {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }

  // A manual result can be clicked from an old search modal after the user
  // changed season.  Refuse an explicitly-labelled wrong-season release
  // before it ever reaches WebTorrent.  The import-side correction remains a
  // safety net for legacy clients and races, but the normal path must make the
  // mismatch visible rather than downloading a release under a false link.
  const releaseTitle = typeof body.releaseTitle === "string" ? body.releaseTitle : "";
  if (isBleachSequelTitle(releaseTitle) && /bleach|ブリーチ|\btybw\b|sennen[ ._-]*kessen|千年血戦/i.test(releaseTitle) && !linkedSeries) return NextResponse.json({ error: "bleach_target_required" }, { status: 422 });
  if (linkedSeries?.tmdbId === BLEACH_TMDB_ID && decodedRef?.kind === "episode" && !bleachEpisodeInScope(decodedRef.season, decodedRef.episode, seriesPart, bleachPart)) return NextResponse.json({ error: "season_mismatch" }, { status: 422 });
  const bleachSource = linkedSeries?.tmdbId === BLEACH_TMDB_ID && decodedRef?.kind === "episode" ? bleachReleaseSource(releaseTitle, decodedRef.season, decodedRef.episode) : null;
  if (linkedSeries?.tmdbId === BLEACH_TMDB_ID && decodedRef?.kind === "episode" && isBleachSequelTitle(releaseTitle)) {
    if (!bleachReleaseTargets([{ season: decodedRef.season, episode: decodedRef.episode }], releaseTitle).length) return NextResponse.json({ error: "season_mismatch" }, { status: 422 });
  }
  // Une intégrale choisie depuis une saison (l'écran de recherche cible par défaut la première saison
  // qui manque, parfois les Spéciales) concerne la série entière : sinon elle est rangée dans cette
  // seule saison et le reste du pack est ignoré (Batman : 1 fichier importé sur 85).
  if (decodedRef?.kind === "season" && releaseTitle && linkedSeries && linkedSeries.tmdbId !== BLEACH_TMDB_ID) {
    const parsed = parseRelease(releaseTitle);
    if (isCompleteSeriesPackTitle(releaseTitle, linkedSeries.seasons.length, undefined, parsed.episode, parsed.season)) {
      decodedRef = { kind: "series", seriesId: decodedRef.seriesId };
      libraryRef = encodeLibraryRef(decodedRef);
    }
  }
  if (decodedRef?.kind === "season" && releaseTitle) {
    const parsedSeason = parseRelease(releaseTitle).season;
    if (parsedSeason != null && parsedSeason !== decodedRef.season && !(linkedSeries?.tmdbId === BLEACH_TMDB_ID && decodedRef.season === 17 && isBleachSequelTitle(releaseTitle))) {
      return NextResponse.json({
        error: "season_mismatch",
        expectedSeason: decodedRef.season,
        detectedSeason: parsedSeason,
      }, { status: 422 });
    }
  }

  // Grab manuel sur un film DÉJÀ disponible (movie.file) : c'est un
  // REMPLACEMENT — marquer l'intention "replace" sur l'infoHash de la release
  // grabée AVANT le grab, pour que le callback d'import (applyImportedFiles →
  // finalizeReplacePath) supprime l'ancien fichier et renomme le nouveau vers
  // son nom final au lieu de laisser le moteur créer " (2)"/" (3)". Première
  // acquisition (movie.file === null) : aucune intention, rien à remplacer.
  // Les séries/épisodes ne sont jamais concernés.
  const versionInfoHash = typeof body.infoHash === "string" ? body.infoHash : null;
  if (isBlockedRelease(versionInfoHash)) {
    return NextResponse.json({ error: "release_blocked" }, { status: 409 });
  }
  if (versionInfoHash && decodedRef?.kind === "movie") {
    const movie = getMovie(decodedRef.movieId);
    if (movie?.file) markPendingVersionIntent(versionInfoHash, "replace");
  }

  const resolved = await buildGrabPayload({
    magnetUrl: body.magnetUrl,
    downloadUrl: body.downloadUrl,
    indexerId: body.indexerId,
    clientSupplied: true,
  });
  if ("error" in resolved) {
    return NextResponse.json({ error: "download_failed", detail: resolved.error }, { status: 502 });
  }

  // Mirror autoGrabSeries's episodeTargets: without them the engine has NO
  // file list to match against, so _import pulls in every file of the pack
  // and renames anything it can't episode-tag to an empty "S01E" name —
  // multiple such files then collide on the same destination and silently
  // overwrite each other (confirmed live: a Noblesse season pack collapsed
  // into a single "Noblesse - S01E.mkv", 11 episodes never imported). A
  // manual grab from a library card must behave exactly like an automatic
  // one for the same season/series.
  // `replaceExisting: false` (case décochée dans la fenêtre d'intégrale) ne vise que les manquants.
  const replaceExisting = body.replaceExisting !== false;
  let episodeTarget: { season: number; episode: number } | undefined;
  let episodeTargets: { season: number; episode: number }[] | undefined;
  if (decodedRef?.kind === "episode") {
    episodeTarget = bleachSource ? { season: bleachSource.seasonNumber, episode: bleachSource.episodeNumber } : { season: decodedRef.season, episode: decodedRef.episode };
  } else if (decodedRef?.kind === "season" || decodedRef?.kind === "series") {
    const series = getSeries(decodedRef.seriesId);
    if (series) {
      const targets: { season: number; episode: number }[] = [];
      for (const s of series.seasons) {
        if (decodedRef.kind === "season" && s.seasonNumber !== decodedRef.season) continue;
        if (!s.monitored && series.tmdbId !== BLEACH_TMDB_ID) continue;
        for (const ep of s.episodes) {
          if (series.tmdbId === BLEACH_TMDB_ID && !bleachEpisodeInScope(s.seasonNumber, ep.episodeNumber, seriesPart, bleachPart)) continue;
          // Choix manuel d'une release : elle REMPLACE ce qui existe déjà dans la portée choisie
          // (saison ou série), pas seulement ce qui manque. Les fichiers déjà présents sont remplacés
          // à l'import (prepareEpisodeReplacements), jamais doublonnés en « (2) ».
          if (series.tmdbId === BLEACH_TMDB_ID || (ep.monitored && (replaceExisting || ep.status === "missing" || ep.status === "searching"))) {
            targets.push({ season: s.seasonNumber, episode: ep.episodeNumber });
          }
        }
      }
      if (targets.length > 0) episodeTargets = targets;
    }
  }

  try {
    const planned = await prepareBleachGrab(libraryRef ?? "", releaseTitle, episodeTarget, episodeTargets);
    const single = planned.targets ? planned.single : withFanVersionTarget(libraryRef, planned.single);
    const multiple = planned.targets ? planned.multiple : withEpisodeTitles(libraryRef, planned.multiple);
    const res = await fetch(`${ENGINE_BASE}/torrents`, {
      method: "POST",
      headers: engineHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({
        ...resolved,
        category,
        libraryRef,
        title: category === "series" ? await engineSeriesTitle(libraryRef, body.title ?? null) : body.title ?? null,
        year: body.year ?? null,
        episodeTarget: single,
        episodeTargets: multiple,
      }),
    });
    const data = await res.json();
    if (res.ok && data.state === "completed" && linkedSeries && isFankaiId(linkedSeries.tmdbId)) {
      return NextResponse.json(data);
    }
    const replacingInfoHash = typeof body.replacingInfoHash === "string" ? body.replacingInfoHash : null;
    if (res.ok && libraryRef && data.infoHash) {
      if (planned.targets && linkedSeries) markBleachGrabTargets(linkedSeries.id, data.infoHash, planned.targets);
      else applyDownloadingStatus(libraryRef, data.infoHash, replacingInfoHash, bleachSource);
    }

    // Manual grab = user picked this release with their own eyes; the
    // blocklist ("mots interdits") is an AUTOMATIC-search rule and must not
    // veto it. Mark the engine-resolved infoHash so the import callback
    // skips its post-download blocked-word check for this torrent.
    if (res.ok && typeof data.infoHash === "string") markManualGrab(data.infoHash);

    // Log the grab event when the engine accepted the torrent
    if (res.ok && data.infoHash) {
      const relQual = body.quality || "Inconnue";
      const relSize = body.size ?? 0;
      const relScore = body.score ?? 0;
      const relProtocol = body.protocol ?? "torrent";
      const relSeeders = body.seeders ?? 0;
      const relLeechers = body.leechers ?? 0;
      const indexerName = body.indexerName ?? body.indexerId ?? "Inconnu";
      // Resolve the real tmdbId for the href — the previous version left the
      // id segment out entirely (`/title/movie/?year=...`), a dead link for
      // every manually-grabbed release logged through this route.
      const refMedia = decodedRef
        ? decodedRef.kind === "movie"
          ? getMovie(decodedRef.movieId)
          : getSeries(decodedRef.seriesId)
        : null;

      // Complete-series pack (kind series): report how many episodes/seasons
      // the torrent covers, so Activité labels it "Intégrale — X épisodes".
      let packEpisodeCount: number | undefined;
      let seasonCount: number | undefined;
      if (decodedRef?.kind === "series" && refMedia && "seasons" in refMedia) {
        const monitoredSeasons = refMedia.seasons.filter((s) => s.monitored);
        packEpisodeCount = monitoredSeasons.reduce((sum, s) => sum + s.episodes.filter((e) => e.monitored).length, 0);
        seasonCount = monitoredSeasons.filter((s) => s.episodes.some((e) => e.monitored)).length;
      }

      logActivityV2({
        kind: "grabbed",
        media: {
          id: decodedRef
            ? (decodedRef.kind === "movie" ? decodedRef.movieId : decodedRef.seriesId)
            : data.infoHash,
          title: body.title ?? body.indexerName ?? "Inconnu",
          type: category,
          season: decodedRef?.kind === "series" ? 0 : undefined,
          packEpisodeCount,
          seasonCount,
          href: refMedia ? `/title/${category}/${refMedia.tmdbId}` : "#",
          posterPath: refMedia?.posterPath ?? null,
          tmdbId: refMedia?.tmdbId,
        },
        actor: "system",
        release: createReleaseRef(indexerName, data.name ?? "Release", relProtocol, relSize, relQual, relScore, relSeeders, relLeechers),
        download: createDownloadRef("Movviz", data.infoHash, 0, 0, 0, 0, 0, relSeeders, "downloading"),
        metadata: { libraryRef: libraryRef ?? undefined, year: body.year ?? undefined },
      });
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    if (["bleach_engine_update_required", "bleach_plex_order_unverified", "bleach_release_coverage_unverified", "bleach_episode_unmapped", "bleach_repair_required"].includes(reason)) {
      return NextResponse.json({ error: reason }, { status: 409 });
    }
    return NextResponse.json({ error: "engine_unreachable" }, { status: 503 });
  }
}
