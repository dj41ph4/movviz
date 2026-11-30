import type { LibraryEpisode, LibrarySeries } from "./types";
import { episodeStatus } from "./releaseSchedule";
import { anthologyFor } from "./anthologyIds";

/**
 * One file on disk belongs to one series. 384 episode files were held by two
 * series at once on 2026-11-29: Plex took the « Dragon Ball GT FAN-CUT »
 * folder for the official Dragon Ball GT and its sync linked the fan files to
 * it; older homonyms (Dark / Dark Matter, Spider-Noir / Spider-Man…) held the
 * other show's files as « available » episodes they never had.
 *
 * The owner is decided from what Movviz itself knows, never from a title:
 *   0. only the holders whose recorded size is the size of the file really
 *      on disk: an import that rewrote the path (the official Dragon Ball Z
 *      Kaï over the Fan-Kai one, same folder) leaves the other record with
 *      a size that no longer exists. The date can't tell: a rewrite keeps
 *      the first arrival date;
 *   1. among them, the series Movviz imported the file into — the latest
 *      import when several did;
 *   2. otherwise the single series Plex linked the file to.
 * No owner (two Plex links, two imports at the same instant) → untouched.
 */

export function samePathKey(p: string): string {
  return p.replace(/\\/g, "/").normalize("NFC").toLowerCase();
}

/** Show/season/file: the same physical file seen through two mounts (Plex's and Movviz's). */
export function physicalSuffixKey(p: string): string {
  return samePathKey(p).split("/").filter(Boolean).slice(-3).join("/");
}

export type SharedFileFix = { seriesId: string; seasonNumber: number; episodeNumber: number; ownerSeriesId: string; path: string };

type Holder = { series: LibrarySeries; ep: LibraryEpisode };

function ownerOf(all: Holder[], diskSize?: (path: string) => number | null): string | null {
  const size = diskSize ? diskSize(all[0].ep.file!.diskPath || all[0].ep.file!.path) : null;
  const sized = size != null ? all.filter((h) => h.ep.file?.size === size) : [];
  const holders = sized.length > 0 ? sized : all;
  const imported = holders.filter((h) => h.ep.lastImportedInfoHash);
  if (imported.length > 0) {
    const latest = Math.max(...imported.map((h) => h.ep.file?.addedAt ?? 0));
    const owners = new Set(imported.filter((h) => (h.ep.file?.addedAt ?? 0) === latest).map((h) => h.series.id));
    return owners.size === 1 ? [...owners][0] : null;
  }
  const plex = new Set(holders.filter((h) => h.ep.plexRatingKey).map((h) => h.series.id));
  return plex.size === 1 ? [...plex][0] : null;
}

export function planSharedFileFixes(allSeries: readonly LibrarySeries[], diskSize?: (path: string) => number | null): SharedFileFix[] {
  const byPath = new Map<string, Holder[]>();
  for (const series of allSeries) {
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        if (!ep.file?.path) continue;
        const key = samePathKey(ep.file.path);
        const list = byPath.get(key);
        if (list) list.push({ series, ep }); else byPath.set(key, [{ series, ep }]);
      }
    }
  }
  const fixes: SharedFileFix[] = [];
  for (const holders of byPath.values()) {
    // Several episodes of ONE series on one file (double episode, combined file) is normal.
    if (new Set(holders.map((h) => h.series.id)).size < 2) continue;
    const owner = ownerOf(holders, diskSize);
    if (!owner) continue;
    for (const h of holders) {
      if (h.series.id === owner) continue;
      fixes.push({ seriesId: h.series.id, seasonNumber: h.ep.seasonNumber, episodeNumber: h.ep.episodeNumber, ownerSeriesId: owner, path: h.ep.file!.path });
    }
  }
  return fixes;
}

function titleKey(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/\{(?:tmdb|tvdb|imdb)-[^{}]+\}/g, "")
    .replace(/\((?:19|20)\d\d\)/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function seriesNames(series: LibrarySeries): string[] {
  return [series.title, series.originalTitle, ...(series.aliases ?? [])].map(titleKey).filter(Boolean);
}

/**
 * A file filed in another series' own folder. Dragon Ball Z held 13 files of
 * « Dragon Ball/Saison 1 » (2026-11-30): nothing else held those paths, so
 * the shared-path rule never saw them. The episode lets go only when nothing
 * says the file is its own — not imported into it by Movviz, not linked to
 * it by Plex — and the folder bears exactly the name of one other series of
 * the library and not its own. Anthologies (Monster: four TMDb series, one
 * Plex folder) are left alone.
 */
export function planForeignFolderFixes(allSeries: readonly LibrarySeries[]): SharedFileFix[] {
  const byName = new Map<string, Set<string>>();
  for (const series of allSeries) {
    for (const name of seriesNames(series)) {
      const set = byName.get(name);
      if (set) set.add(series.id); else byName.set(name, new Set([series.id]));
    }
  }
  const fixes: SharedFileFix[] = [];
  for (const series of allSeries) {
    if (anthologyFor(series.tmdbId)) continue;
    const own = new Set(seriesNames(series));
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        const filePath = ep.file?.path;
        if (!filePath || ep.lastImportedInfoHash || ep.plexRatingKey) continue;
        const parts = filePath.replace(/\\/g, "/").split("/").filter(Boolean);
        // <root…>/<series folder>/<season folder>/<file>: a flat layout has no series folder.
        if (parts.length < 4) continue;
        const folder = titleKey(parts[parts.length - 3]);
        if (!folder || own.has(folder)) continue;
        const owners = [...(byName.get(folder) ?? [])].filter((id) => id !== series.id);
        if (owners.length !== 1) continue;
        const owner = allSeries.find((s) => s.id === owners[0]);
        if (!owner || anthologyFor(owner.tmdbId)) continue;
        fixes.push({ seriesId: series.id, seasonNumber: ep.seasonNumber, episodeNumber: ep.episodeNumber, ownerSeriesId: owner.id, path: filePath });
      }
    }
  }
  return fixes;
}

/**
 * The episode lets go of a file that belongs to another series. It becomes
 * unmonitored: it never had this file, and turning it « missing » must not
 * start a download nobody asked for (Doctor Who 1963 would have meant 800).
 */
export function detachForeignFile(ep: LibraryEpisode): LibraryEpisode {
  return {
    ...ep,
    status: episodeStatus(ep.airDate, ep.title),
    file: null,
    plexRatingKey: null,
    playbackSource: null,
    lastImportedInfoHash: null,
    monitored: false,
  };
}

/** Suffix keys of the files Movviz imported into another series than `seriesId`. */
export function filesImportedElsewhere(allSeries: readonly LibrarySeries[], seriesId: string): Set<string> {
  const out = new Set<string>();
  for (const series of allSeries) {
    if (series.id === seriesId) continue;
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        if (ep.file?.path && ep.lastImportedInfoHash) out.add(physicalSuffixKey(ep.file.path));
      }
    }
  }
  return out;
}

/** Applies planSharedFileFixes to the stored library. Returns the number of episodes detached. */
export async function fixSharedEpisodeFiles(): Promise<number> {
  const { loadSeries, getSeries, updateSeries } = await import("./store");
  const fs = await import("node:fs");
  const diskSize = (p: string) => { try { return fs.statSync(p).size; } catch { return null; } };
  const all = loadSeries();
  const fixes = [...planSharedFileFixes(all, diskSize), ...planForeignFolderFixes(all)];
  if (fixes.length === 0) return 0;
  const bySeries = new Map<string, SharedFileFix[]>();
  for (const f of fixes) bySeries.set(f.seriesId, [...(bySeries.get(f.seriesId) ?? []), f]);
  let detached = 0;
  const { recordSearchLog } = await import("@/lib/diagnostic/searchLog");
  for (const [seriesId, list] of bySeries) {
    const series = getSeries(seriesId);
    if (!series) continue;
    const wanted = new Set(list.map((f) => `${f.seasonNumber}-${f.episodeNumber}|${samePathKey(f.path)}`));
    let n = 0;
    const seasons = series.seasons.map((season) => ({
      ...season,
      episodes: season.episodes.map((ep) => {
        if (!ep.file?.path || !wanted.has(`${ep.seasonNumber}-${ep.episodeNumber}|${samePathKey(ep.file.path)}`)) return ep;
        n++;
        return detachForeignFile(ep);
      }),
    }));
    if (n === 0) continue;
    updateSeries(seriesId, { seasons });
    detached += n;
    const owner = getSeries(list[0].ownerSeriesId);
    recordSearchLog("info", "library.shared_file", `${series.title} : ${n} épisode(s) rendaient les fichiers de « ${owner?.title ?? list[0].ownerSeriesId} » — liens retirés`);
  }
  return detached;
}
