import type { LibrarySeries } from "./types";
import { episodeStatus } from "./releaseSchedule";
import { isFankaiId } from "@/lib/metadata/fankaiWikitext";

/**
 * Same rule as the engine (engine/src/naming.mjs): numbers that are never an
 * episode number, then a run of three or more episodes in one file name.
 */
const TECHNICAL_NUMBER_RE = /\[[0-9a-f]{8}\]|\b(?:2160|1440|1080|720|576|480)[pi]\b|\b(?:x|h)[ .]?26[45]\b|\b(?:12|10|8)[ -]?bits?\b|(?<!\d)[257]\.[01](?!\d)|\b(?:e-?)?ac-?3\b|\bmp3\b|\b(?:19|20)\d{2}\b|\bv\d\b/gi;
const VIDEO_EXT_RE = /\.(mkv|mp4|avi|ts|m2ts|wmv|mov|webm|flv)$/i;

export function isEpisodeRangeCompilation(name: string): boolean {
  const clean = String(name ?? "").replace(VIDEO_EXT_RE, "").replace(TECHNICAL_NUMBER_RE, " ");
  for (const m of clean.matchAll(/(?<![\p{L}\p{N}])(\d{1,4})-(\d{1,4})(?![\p{L}\p{N}])/gu)) {
    const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
    if (a >= 1 && b - a >= 2 && b - a <= 50) return true;
  }
  return false;
}

export interface TorrentFileInfo { name: string; length: number }

export interface CompilationFix {
  seriesId: string;
  seasonNumber: number;
  episodeNumber: number;
  path: string;
  sourceName: string;
}

/**
 * An episode whose imported file is, in its own torrent, a compilation of
 * several episodes (« Dragon.Ball.Z.FUSION.254-258… » filed as S09E10,
 * 2026-11-30). The torrent file is the one of exactly the same size; an
 * ambiguous size, a file the engine no longer lists, or an episode already
 * known to hold a combined file are left alone.
 */
export function planCompilationFixes(
  allSeries: readonly LibrarySeries[],
  torrentFiles: (infoHash: string) => readonly TorrentFileInfo[] | null | undefined,
): CompilationFix[] {
  const fixes: CompilationFix[] = [];
  for (const series of allSeries) {
    // A fan version's part covers a range on purpose (« Saga Baby (Ep 1-16) »).
    if (isFankaiId(series.tmdbId)) continue;
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        const hash = ep.lastImportedInfoHash;
        if (!ep.file?.path || !hash || ep.combinedFile) continue;
        const files = torrentFiles(hash);
        if (!files?.length) continue;
        const same = files.filter((f) => f.length === ep.file!.size);
        if (same.length !== 1 || !isEpisodeRangeCompilation(same[0].name)) continue;
        fixes.push({ seriesId: series.id, seasonNumber: ep.seasonNumber, episodeNumber: ep.episodeNumber, path: ep.file.diskPath ?? ep.file.path, sourceName: same[0].name });
      }
    }
  }
  return fixes;
}

const checkedHashes = new Map<string, TorrentFileInfo[] | null>();

/**
 * Applies planCompilationFixes: the episode goes back to missing (still
 * monitored, so a real episode is searched again), and the compilation file
 * leaves the series folder for the trash (or is deleted when no trash is set).
 */
export async function fixCompilationImports(): Promise<number> {
  const { loadSeries, getSeries, updateSeries } = await import("./store");
  const { engineGet } = await import("@/lib/engine/server");
  const all = loadSeries();
  const hashes = new Set<string>();
  for (const s of all) for (const se of s.seasons) for (const ep of se.episodes) {
    if (ep.file?.path && ep.lastImportedInfoHash && !checkedHashes.has(ep.lastImportedInfoHash)) hashes.add(ep.lastImportedInfoHash);
  }
  for (const hash of hashes) {
    const t = await engineGet<{ files?: Array<{ name?: string; path?: string; length?: number }> }>(`torrents/${hash}`);
    const files = t?.files?.map((f) => ({ name: String(f.name ?? f.path ?? ""), length: Number(f.length ?? -1) })) ?? null;
    checkedHashes.set(hash, files);
  }
  const fixes = planCompilationFixes(all, (h) => checkedHashes.get(h));
  if (fixes.length === 0) return 0;

  const fs = await import("node:fs");
  const { getTrashConfig, addTrashEntry } = await import("./trashStore");
  const { moveToTrash } = await import("./trashMove");
  const { withKeyLock } = await import("./locks");
  const { recordSearchLog } = await import("@/lib/diagnostic/searchLog");
  let fixed = 0;
  for (const fix of fixes) {
    await withKeyLock(`series:${fix.seriesId}`, async () => {
      const series = getSeries(fix.seriesId);
      const ep = series?.seasons.find((s) => s.seasonNumber === fix.seasonNumber)?.episodes.find((e) => e.episodeNumber === fix.episodeNumber);
      if (!series || !ep?.file || (ep.file.diskPath ?? ep.file.path) !== fix.path || ep.activeInfoHash) return;
      const heldElsewhere = loadSeries().some((s) => s.seasons.some((se) => se.episodes.some((o) =>
        !(s.id === fix.seriesId && o.seasonNumber === fix.seasonNumber && o.episodeNumber === fix.episodeNumber) &&
        !!o.file && (o.file.diskPath ?? o.file.path) === fix.path)));
      if (!heldElsewhere && fs.existsSync(fix.path)) {
        const trashRoot = getTrashConfig().seriesPath;
        if (trashRoot) {
          const trashed = await moveToTrash(fix.path, trashRoot);
          addTrashEntry({ id: `episode:${series.id}:${fix.seasonNumber}:${fix.episodeNumber}:${Date.now()}`, kind: "series", title: `${series.title} — S${fix.seasonNumber}E${fix.episodeNumber}`, trashPath: trashed, deletedAt: Date.now() });
        } else {
          await fs.promises.unlink(fix.path);
        }
      }
      updateSeries(series.id, {
        seasons: series.seasons.map((season) => season.seasonNumber !== fix.seasonNumber ? season : {
          ...season,
          episodes: season.episodes.map((e) => e.episodeNumber !== fix.episodeNumber ? e : {
            ...e, status: episodeStatus(e.airDate, e.title), file: null, plexRatingKey: null, playbackSource: null, lastImportedInfoHash: null,
          }),
        }),
      });
      fixed++;
      recordSearchLog("info", "library.compilation_file", `${series.title} S${fix.seasonNumber}E${fix.episodeNumber} : « ${fix.sourceName} » contient plusieurs épisodes — fichier retiré, épisode de nouveau recherché`);
    });
  }
  return fixed;
}
