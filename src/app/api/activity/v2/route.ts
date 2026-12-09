import { torrentActivityStatus } from "@/lib/activity/v2/torrentStatus";
import { resolveQueueSnapshot } from "@/lib/activity/v2/queueSnapshot";
import { selectHistoryPage } from "@/lib/activity/v2/historyPage";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { loadActivityV2 } from "@/lib/activity/v2/store";
import { loadActivity } from "@/lib/activity/store";
import { loadRequests } from "@/lib/requests/store";
import { getIndexer } from "@/lib/indexers/store";
import { loadMovies, loadSeries, libraryFilePaths } from "@/lib/library/store";
import { memoizeByFileMtimes, memoizeByFileMtimesAsync } from "@/lib/fsJsonCache";
import { getHashIndexPool } from "@/lib/workers/hashIndexPool";
import { DEFAULT_QUALITY_PROFILES } from "@/lib/library/qualityProfiles";
import { ENGINE_BASE, engineHeaders } from "@/lib/engine/server";
import type { ActivityEntry, QueueItem, WantedItem, ActivityMedia } from "@/lib/activity/v2/types";
import type { LibraryMovie, LibrarySeries } from "@/lib/library/types";
import { decodeLibraryRef } from "@/lib/library/types";
import type { User } from "@/lib/auth/types";
import { computeHashIndex, type HashIndexResult, type HashIndexEntry } from "@/lib/library/hashIndexCompute";
import { parseRelease } from "@/lib/naming/parser";
import { presentBleachActivityMedia } from "@/lib/metadata/bleachPresentation";

function presentEntry<T extends { media: ActivityMedia }>(entry: T): T {
  return entry.media ? { ...entry, media: presentBleachActivityMedia(entry.media) } : entry;
}

const CONFIG_DIR =
  process.env.MOVVIZ_CONFIG_DIR ??
  process.env.MOVVIZ_DATA_DIR ??
  path.join(process.cwd(), ".movviz-data");
/** Source files behind buildReleaseLookup — it only needs recomputing when one of them changes. */
const RELEASE_LOOKUP_FILES = [
  path.join(CONFIG_DIR, "activity.json"),
  path.join(CONFIG_DIR, "activity-v2.json"),
  path.join(CONFIG_DIR, "indexers.json"),
];

export const dynamic = "force-dynamic";

function getUserTmdbIds(user: User): Set<number> {
  return new Set(loadRequests().filter((r) => r.userId === user.id).map((r) => r.tmdbId));
}

async function fetchEngine(path: string): Promise<unknown> {
  try {
    const res = await fetch(`${ENGINE_BASE}/${path}`, {
      headers: engineHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const user = requireUser(request);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") as "queue" | "history" | "failures" | "wanted" | "unlinked" | null;

  try {
    switch (tab) {
      case "queue":
        return await getQueue(user);
      case "history":
        return await getHistory(user, searchParams);
      case "failures":
        return await getFailures(user, searchParams);
      case "wanted":
        return await getWanted(user);
      case "unlinked":
        return await getUnlinked(user);
      default:
        return NextResponse.json({ error: "Invalid tab" }, { status: 400 });
    }
  } catch (error) {
    console.error("Activity API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

interface ResolvedRelease {
  indexer: string;
  quality: string;
  score: number;
  seeders: number;
  leechers: number;
}

/**
 * Every real grab already records its actual indexer/quality/score — in the
 * v2 log for a manual pick from Search, in the legacy log (as an indexer id)
 * for an automatic grab. getQueue() used to ignore both and fabricate a
 * value instead ("YGG" for a movie, "Torrent9" for a series, always
 * "1080p"/"720p") — invented data shown as fact. This looks the real record
 * up by infoHash, newest first, and only falls back to parsing the release
 * title (or "Inconnu") when truly nothing was ever recorded for it — e.g. a
 * torrent added by hand outside Movviz's own search/grab flow.
 */
/**
 * Keyed by infoHash (primary) and by libraryRef (fallback, e.g.
 * "movie:mv_xxx" or "episode:sr_xxx:1:2") — the engine can end up reporting
 * a different infoHash representation than what got logged at grab time for
 * the same torrent (hybrid v1/v2 BitTorrent hashes), so infoHash alone can
 * miss a release Movviz genuinely searched for and grabbed itself. libraryRef
 * isn't derived from the torrent at all, so it isn't affected by that.
 */
function buildReleaseLookup(): { byHash: Map<string, ResolvedRelease>; byLibraryRef: Map<string, ResolvedRelease> } {
  return memoizeByFileMtimes("activity-v2-release-lookup", RELEASE_LOOKUP_FILES, buildReleaseLookupImpl);
}

function buildReleaseLookupImpl(): { byHash: Map<string, ResolvedRelease>; byLibraryRef: Map<string, ResolvedRelease> } {
  const byHash = new Map<string, ResolvedRelease>();
  const byLibraryRef = new Map<string, ResolvedRelease>();

  // Legacy log first (oldest source) so the v2 log below — checked second —
  // wins on any overlapping key, since it's the more complete record.
  for (const entry of loadActivity()) {
    const hash = entry.details?.infoHash;
    const ref = entry.details?.libraryRef;
    if (!hash && !ref) continue;
    const indexerId = entry.details?.indexer;
    const indexerName = indexerId ? (getIndexer(indexerId)?.name ?? indexerId) : "Inconnu";
    const quality = extractResolution(entry.details?.releaseTitle ?? "") ?? "Inconnu";
    const resolved = { indexer: indexerName, quality, score: 0, seeders: 0, leechers: 0 };
    if (hash && !byHash.has(hash)) byHash.set(hash, resolved);
    if (ref && !byLibraryRef.has(ref)) byLibraryRef.set(ref, resolved);
  }

  for (const entry of loadActivityV2()) {
    const hash = entry.download?.infoHash;
    const rawRef = entry.metadata?.libraryRef;
    const ref = typeof rawRef === "string" ? rawRef : undefined;
    if (!entry.release || (!hash && !ref)) continue;
    const resolved = {
      indexer: entry.release.indexer || "Inconnu",
      quality: entry.release.quality || "Inconnu",
      score: entry.release.score ?? 0,
      seeders: entry.release.seeders ?? 0,
      leechers: entry.release.leechers ?? 0,
    };
    if (hash) byHash.set(hash, resolved);
    if (ref) byLibraryRef.set(ref, resolved);
  }

  return { byHash, byLibraryRef };
}

/**
 * infoHash → owning library item, built in ONE pass over the whole library
 * and memoized until a library file actually changes. getQueue() used to
 * re-scan every episode of every series PER TORRENT on every 3 s poll —
 * with ~640 series (~42 000 episodes) and a handful of active torrents,
 * that was hundreds of thousands of episode iterations per poll, a real
 * chunk of the latency the queue tab showed on the NAS.
 *
 * Also returns id-keyed lookups for movies/series — `activeInfoHash` is
 * deliberately cleared back to null once a download is imported (see
 * import/route.ts), so a completed torrent still sitting in the engine's
 * list falls out of `byHash` right after import. getQueue() falls back to
 * decoding the torrent's own `libraryRef` (set once at grab time, unrelated
 * to the mutable library record) and resolving it here by id instead, so a
 * completed/imported item keeps its real title/type/link forever instead of
 * degrading to the raw release filename.
 *
 * The actual reduction lives in hashIndexCompute.ts (computeHashIndex) —
 * duplicated (kept in sync) in workers/hashIndexWorker.mjs so a worker_threads
 * pool can run it off the main thread for a large library. Dispatched there
 * first; falls straight back to the inline computation on ANY worker failure
 * (pool exhausted, timeout, worker crash, or — notably — a packaged/standalone
 * build where the worker script didn't get traced/copied correctly) so a
 * worker-pool problem degrades to "a bit more main-thread CPU", never to a
 * broken queue.
 */
async function buildHashIndex(): Promise<HashIndexResult> {
  return memoizeByFileMtimesAsync("activity-v2-hash-index", libraryFilePaths(), async () => {
    const movies = loadMovies();
    const series = loadSeries();
    try {
      return await getHashIndexPool().run({ movies, series });
    } catch (err) {
      console.error("[activity/v2] hash index worker failed, falling back to main thread:", err);
      return computeHashIndex(movies, series);
    }
  });
}

/** Fallback resolution for a torrent whose library record no longer carries
 *  a matching activeInfoHash (see buildHashIndex doc) — decodes the
 *  engine-persisted libraryRef instead. */
function resolveFromLibraryRef(
  libraryRef: string | null | undefined,
  moviesById: Map<string, LibraryMovie>,
  seriesById: Map<string, LibrarySeries>
): HashIndexEntry {
  if (!libraryRef) return {};
  const ref = decodeLibraryRef(libraryRef);
  if (!ref) return {};
  if (ref.kind === "movie") {
    const movie = moviesById.get(ref.movieId);
    return movie ? { movie } : {};
  }
  const series = seriesById.get(ref.seriesId);
  if (!series) return {};
  if (ref.kind === "series") {
    const count = series.seasons.reduce((sum, se) => sum + se.episodes.filter((e) => e.monitored).length, 0);
    return { seriesMatch: { series, season: 0, episode: 0, count: count || 1 } };
  }
  if (ref.kind === "season") {
    const season = series.seasons.find((se) => se.seasonNumber === ref.season);
    const count = season?.episodes.length ?? 1;
    return { seriesMatch: { series, season: ref.season, episode: season?.episodes[0]?.episodeNumber ?? 1, count } };
  }
  return { seriesMatch: { series, season: ref.season, episode: ref.episode, count: 1 } };
}

async function getQueue(user: User): Promise<NextResponse> {
  const snapshot = resolveQueueSnapshot(await fetchEngine("torrents"));
  if (!snapshot) return NextResponse.json({ error: "engine_unavailable" }, { status: 503 });
  const torrents = snapshot.torrents;
  const { byHash: hashIndex, moviesById, seriesById } = await buildHashIndex();
  const { byHash: releaseByHash, byLibraryRef: releaseByLibraryRef } = buildReleaseLookup();

    let items: QueueItem[] = torrents.map(t => {
      const { movie, seriesMatch } = hashIndex.get(t.infoHash)
        ?? resolveFromLibraryRef(t.libraryRef, moviesById, seriesById);

      const media: ActivityMedia = movie
        ? { id: movie.id, title: movie.title, type: "movie", href: `/title/movie/${movie.tmdbId}`, tmdbId: movie.tmdbId, posterPath: movie.posterPath }
        : seriesMatch
          ? {
              id: seriesMatch.series.id, title: seriesMatch.series.title, type: "series",
              season: seriesMatch.season, episode: seriesMatch.episode,
              isCompleteSeriesPack: !!t.libraryRef && decodeLibraryRef(t.libraryRef)?.kind === "series",
              posterPath: seriesMatch.series.posterPath,
              packEpisodeCount: seriesMatch.count > 1 ? seriesMatch.count : undefined,
              // season === 0 = the torrent spans multiple seasons (an
              // intégrale, whether or not it covers every monitored season —
              // some may already be available under a different hash).
              // matchedSeasonCount (from the hash index) reflects exactly
              // how many seasons THIS torrent covers; the libraryRef-fallback
              // path doesn't know the actual match set, so it falls back to
              // every monitored season with content as a best estimate.
              seasonCount: seriesMatch.season === 0
                ? seriesMatch.matchedSeasonCount
                  ?? seriesMatch.series.seasons.filter((se) => se.monitored && se.episodes.some((e) => e.monitored)).length
                  ?? undefined
                : undefined,
              href: `/title/series/${seriesMatch.series.tmdbId}`,
              tmdbId: seriesMatch.series.tmdbId,
            }
          // No hash-index or libraryRef match at all — a torrent added by
          // hand outside Movviz's own search/grab flow, or one whose
          // libraryRef pointed at a since-deleted library item. The raw
          // torrent name alone (e.g. "Pokemon.S04...") rarely tells an admin
          // which of several same-franchise entries it might belong to —
          // parsing it at least surfaces a best-effort title/season guess
          // instead of the bare filename, and `linked: false` lets the UI
          // show it's an unconfirmed guess, not a real match.
          : (() => {
              const parsed = parseRelease(t.name);
              return {
                id: t.infoHash,
                title: parsed.title || t.name,
                type: parsed.season != null ? "series" : "movie",
                season: parsed.season ?? undefined,
                episode: parsed.episode ?? undefined,
                href: "#",
                linked: false,
              } as ActivityMedia;
            })();

      // t.timeRemaining is milliseconds (engine's summary()); QueueItem.download.eta
      // is documented/consumed as seconds everywhere downstream, so convert here.
      const eta = t.timeRemaining != null ? Math.round(t.timeRemaining / 1000) : 0;
      // The engine records the real add time of every torrent — use it. The
      // ETA-based guess only remains for a torrent predating that field.
      const addedAt = t.addedAt ?? Date.now() - (eta > 0 ? eta * 1000 : 3600000);
      // infoHash first (most direct); libraryRef as a fallback for the rare
      // case where the engine's reported hash doesn't match what got logged
      // at grab time — libraryRef isn't derived from the torrent, so it's
      // immune to that. See buildReleaseLookup().
      const resolved = releaseByHash.get(t.infoHash) ?? (t.libraryRef ? releaseByLibraryRef.get(t.libraryRef) : undefined);

      return {
        id: t.infoHash,
        media: presentBleachActivityMedia(media),
        release: {
          indexer: resolved?.indexer ?? "Inconnu",
          releaseTitle: t.name,
          protocol: "torrent" as const,
          size: t.size,
          seeders: t.numPeers,
          leechers: 0,
          age: 0,
          score: resolved?.score ?? 0,
          quality: resolved?.quality ?? extractResolution(t.name) ?? "Inconnu",
          customFormats: []
        },
        download: {
          client: "WebTorrent",
          infoHash: t.infoHash ?? "",
          progress: t.progress,
          downloadSpeed: t.downloadSpeed,
          uploadSpeed: t.uploadSpeed,
          eta,
          ratio: t.ratio ?? 0,
          peers: t.numPeers,
          state: torrentActivityStatus(t),
          downloaded: t.downloaded,
          uploaded: t.uploaded,
          ...(user.role === "admin"
            ? { savePath: t.savePath, fileCount: t.files?.length ?? 0, files: (t.files ?? []).slice(0, 12) }
            : {}),
        },
        status: torrentActivityStatus(t),
        replacementFailure: t.replacementFailure,
        ...(t.importPending ? { importPending: t.importPending } : {}),
        priority: t.priority ?? "medium",
        seeding: t.seeding ?? false,
        seedStatus: t.seedStatus,
        addedAt
      };
    });

  if (user.role !== "admin") {
    const userTmdbIds = getUserTmdbIds(user);
    items = items.filter((item) => item.media.tmdbId != null && userTmdbIds.has(item.media.tmdbId));
  }

  return NextResponse.json({ items, engineUnavailable: snapshot.stale, snapshotAt: snapshot.updatedAt });
}

function historyFilters(params: URLSearchParams) {
  const split = (name: string) => params.get(name)?.split(",").filter(Boolean).slice(0, 30);
  return {
    kinds: split("kinds"), users: split("users"), indexers: split("indexers"),
    query: params.get("q")?.slice(0, 120), after: params.get("after")?.slice(0, 100), limit: 50,
  };
}

async function getHistory(user: User, params: URLSearchParams) {
  let entries = loadActivityV2().filter(e => e.media?.href);
  if (user.role !== "admin") {
    const userTmdbIds = getUserTmdbIds(user);
    entries = entries.filter((e) => e.media.tmdbId != null && userTmdbIds.has(e.media.tmdbId));
  }
  const page = selectHistoryPage(entries, historyFilters(params));
  return NextResponse.json({ ...page, items: page.items.map(presentEntry) });
}

async function getFailures(user: User, params: URLSearchParams) {
  let entries = loadActivityV2().filter(e => e.kind === "failed" && e.media?.href);
  if (user.role !== "admin") {
    const userTmdbIds = getUserTmdbIds(user);
    entries = entries.filter((e) => e.media.tmdbId != null && userTmdbIds.has(e.media.tmdbId));
  }
  const page = selectHistoryPage(entries, historyFilters(params));
  return NextResponse.json({ ...page, items: page.items.map(presentEntry) });
}

/**
 * Files that finished downloading, got renamed/moved onto disk, but were
 * never tied to a library item — a manual magnet/torrent add with no
 * movie/series picked, or any other grab that reached the engine without a
 * libraryRef. See src/app/api/library/manual-link/route.ts for how these get
 * resolved from here.
 */
async function getUnlinked(user: User): Promise<NextResponse<{ items: ActivityEntry[]; total: number }>> {
  if (user.role !== "admin") return NextResponse.json({ items: [], total: 0 });
  const entries = loadActivityV2().filter(e => e.kind === "imported" && e.import && e.media?.href === "#");
  return NextResponse.json({ items: entries, total: entries.length });
}

function resolveQualityProfile(profileId: string) {
  return DEFAULT_QUALITY_PROFILES.find(p => p.id === profileId) ?? DEFAULT_QUALITY_PROFILES[0];
}

/** Best human-readable quality label for a resolution cutoff, e.g. "Ultra-HD (2160p)". */
function formatTargetQuality(profile: { name: string; cutoffResolution: string }): string {
  return `${profile.name} (${profile.cutoffResolution})`;
}

/** True when a file's resolution is at or above the profile's cutoff. */
function isCutoffMet(profile: { cutoffResolution: string }, fileResolution: string | null): boolean {
  const order = ["480p", "720p", "1080p", "1440p", "2160p"];
  const fileIdx = order.indexOf(fileResolution ?? "");
  const cutoffIdx = order.indexOf(profile.cutoffResolution);
  if (fileIdx < 0 || cutoffIdx < 0) return false;
  return fileIdx >= cutoffIdx;
}

function extractResolution(qualityStr: string): string | null {
  const m = qualityStr.match(/\b(4320p|2160p|1440p|1080p|720p|480p)\b/i);
  return m ? m[0].toLowerCase() : null;
}

async function getWanted(user: User): Promise<NextResponse<{ missing: WantedItem[]; cutoffUnmet: WantedItem[] }>> {
  let result = memoizeByFileMtimes("activity-v2-wanted", libraryFilePaths(), computeWanted);
  if (user.role !== "admin") {
    const userTmdbIds = getUserTmdbIds(user);
    result = {
      missing: result.missing.filter((item) => item.media.tmdbId != null && userTmdbIds.has(item.media.tmdbId)),
      cutoffUnmet: result.cutoffUnmet.filter((item) => item.media.tmdbId != null && userTmdbIds.has(item.media.tmdbId)),
    };
  }
  return NextResponse.json(result);
}

function computeWanted(): { missing: WantedItem[]; cutoffUnmet: WantedItem[] } {
  const movies = loadMovies();
  const series = loadSeries();

  const missing: WantedItem[] = [];
  const cutoffUnmet: WantedItem[] = [];

  // Movies
  for (const movie of movies) {
    if (!movie.monitored) continue;
    const profile = resolveQualityProfile(movie.qualityProfileId);
    const targetLabel = formatTargetQuality(profile);

    if (movie.status === "missing") {
      missing.push({
        media: {
          id: movie.id,
          title: movie.title,
          type: "movie",
          tmdbId: movie.tmdbId,
          href: `/title/movie/${movie.tmdbId}`
        },
        monitored: true,
        status: "missing",
        targetQuality: targetLabel,
        releaseDate: movie.releaseDate ?? undefined,
        lastSearch: movie.addedAt
      });
    } else if (movie.status === "available" && movie.file) {
      const fileRes = extractResolution(movie.file.quality);
      if (!isCutoffMet(profile, fileRes)) {
        cutoffUnmet.push({
          media: {
            id: movie.id,
            title: movie.title,
            type: "movie",
            tmdbId: movie.tmdbId,
            href: `/title/movie/${movie.tmdbId}`
          },
          monitored: true,
          status: "cutoff_unmet",
          currentQuality: movie.file.quality,
          targetQuality: targetLabel,
          releaseDate: movie.releaseDate ?? undefined,
          lastSearch: movie.addedAt
        });
      }
    }
  }

  // Series episodes
  for (const s of series) {
    if (!s.monitored) continue;
    const profile = resolveQualityProfile(s.qualityProfileId);
    const targetLabel = formatTargetQuality(profile);

    for (const season of s.seasons) {
      for (const ep of season.episodes) {
        if (!ep.monitored) continue;
        if (ep.status === "missing") {
          missing.push({
            media: presentBleachActivityMedia({
              id: s.id,
              title: s.title,
              type: "series" as const,
              tmdbId: s.tmdbId,
              season: season.seasonNumber,
              episode: ep.episodeNumber,
              href: `/title/series/${s.tmdbId}`
            }),
            monitored: true,
            status: "missing",
            targetQuality: targetLabel,
            releaseDate: ep.airDate ?? undefined
          });
        } else if (ep.status === "available" && ep.file) {
          const fileRes = extractResolution(ep.file.quality);
          if (!isCutoffMet(profile, fileRes)) {
            cutoffUnmet.push({
              media: presentBleachActivityMedia({
                id: s.id,
                title: s.title,
                type: "series" as const,
                tmdbId: s.tmdbId,
                season: season.seasonNumber,
                episode: ep.episodeNumber,
                href: `/title/series/${s.tmdbId}`
              }),
              monitored: true,
              status: "cutoff_unmet",
              currentQuality: ep.file.quality,
              targetQuality: targetLabel,
              releaseDate: ep.airDate ?? undefined,
              lastSearch: ep.file.addedAt
            });
          }
        }
      }
    }
  }

  return { missing, cutoffUnmet };
}

