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
    // The folder named after a series is the strongest proof there is: the
    // series it is named after owns the file, and that holder is never
    // detached (« L'impératrice remariée » lost its own files to the
    // homonym « L'Impératrice » on 2026-11-29).
    // Homonymous series (same name, two TMDb ids) both « own » the folder: it proves nothing then.
    const inOwnFolder = new Set(holders.filter((h) => fileInOwnFolder(h.series, h.ep.file!.path)).map((h) => h.series.id));
    const owner = inOwnFolder.size === 1 ? [...inOwnFolder][0] : ownerOf(holders, diskSize);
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

/** <root…>/<series folder>/<season folder>/<file>, the series folder bearing one of this series' own names. */
export function fileInOwnFolder(series: LibrarySeries, filePath: string): boolean {
  // Anthologies share one folder between several TMDb series (Monster): the name proves nothing there.
  if (anthologyFor(series.tmdbId)) return false;
  const parts = filePath.replace(/\\/g, "/").split("/").filter(Boolean);
  if (parts.length < 4) return false;
  const folder = titleKey(parts[parts.length - 3]);
  return !!folder && seriesNames(series).includes(folder);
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
 * The episode lets go of a file that belongs to another series. Its
 * monitoring stays exactly as the user set it: only the user decides to stop
 * monitoring an episode, never an automatic fix.
 */
export function detachForeignFile(ep: LibraryEpisode): LibraryEpisode {
  return {
    ...ep,
    status: episodeStatus(ep.airDate, ep.title),
    file: null,
    plexRatingKey: null,
    playbackSource: null,
    lastImportedInfoHash: null,
  };
}

/**
 * Suffix keys of the files another series than `seriesId` owns for sure:
 * Movviz imported them into it, or they sit in the folder named after it.
 */
export function filesImportedElsewhere(allSeries: readonly LibrarySeries[], seriesId: string): Set<string> {
  const out = new Set<string>();
  const self = allSeries.find((s) => s.id === seriesId);
  for (const series of allSeries) {
    if (series.id === seriesId) continue;
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        // The folder only counts when it isn't also named after this series (homonyms prove nothing).
        const ownedByFolder = !!ep.file?.path && fileInOwnFolder(series, ep.file.path) && !(self && fileInOwnFolder(self, ep.file.path));
        if (ep.file?.path && (ep.lastImportedInfoHash || ownedByFolder)) out.add(physicalSuffixKey(ep.file.path));
      }
    }
  }
  return out;
}

export type OverflowAdoption = { seriesId: string; seasonNumber: number; episodeNumber: number; path: string; size: number; template: NonNullable<LibraryEpisode["file"]> };

const OVERFLOW_FILE_RE = /S(\d{1,2})E(\d{1,3})\.(?:mkv|mp4|avi|m4v|ts)$/i;

/**
 * A season folder numbered past the season's end: « Dragon Ball/Saison 1 »
 * holds S01E14…S01E26 while TMDb's season 1 has 13 episodes — the older
 * numbering, where they are the 14th…26th episodes, i.e. TMDb's S2E01–13. Such
 * a file is the next episode in absolute order. Adopted only when the whole
 * season is present in that one folder, the file is held by nobody and the
 * episode it lands on, in a later season, has no file.
 */
export function planOverflowAdoptions(
  allSeries: readonly LibrarySeries[],
  listDir: (dir: string) => readonly string[],
  fileSize: (path: string) => number | null,
): OverflowAdoption[] {
  const held = new Set<string>();
  for (const s of allSeries) for (const se of s.seasons) for (const e of se.episodes) if (e.file?.path) held.add(samePathKey(e.file.path));
  const out: OverflowAdoption[] = [];
  for (const series of allSeries) {
    if (anthologyFor(series.tmdbId)) continue;
    const seasons = series.seasons.filter((s) => s.seasonNumber > 0).sort((a, b) => a.seasonNumber - b.seasonNumber)
      .map((s) => ({ ...s, episodes: [...s.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber) }));
    const absolute = seasons.flatMap((s) => s.episodes);
    if (!absolute.some((e) => !e.file)) continue;
    let offset = 0;
    for (const season of seasons) {
      const count = season.episodes.length;
      const start = offset;
      offset += count;
      if (count === 0 || season.episodes.some((e) => !e.file?.path)) continue;
      const dirs = new Set(season.episodes.map((e) => e.file!.path.replace(/\\/g, "/").replace(/\/[^/]*$/, "")));
      if (dirs.size !== 1) continue;
      if (!absolute.slice(start + count).some((e) => !e.file)) continue;
      const dir = [...dirs][0];
      const overflow = listDir(dir)
        .map((name) => ({ name, m: name.match(OVERFLOW_FILE_RE) }))
        .filter(({ m }) => m && Number(m[1]) === season.seasonNumber && Number(m[2]) > count)
        .sort((a, b) => Number(a.m![2]) - Number(b.m![2]));
      // A run that carries on straight from the season's end (14, 15, 16…), never a stray number.
      if (!overflow.length || overflow.some(({ m }, i) => Number(m![2]) !== count + 1 + i)) continue;
      for (const { name, m } of overflow) {
        if (!m) continue;
        const path = `${dir}/${name}`;
        if (held.has(samePathKey(path))) continue;
        const target = absolute[start + Number(m[2]) - 1];
        if (!target || target.seasonNumber <= season.seasonNumber || target.file) continue;
        const size = fileSize(path);
        if (size == null) continue;
        out.push({ seriesId: series.id, seasonNumber: target.seasonNumber, episodeNumber: target.episodeNumber, path, size, template: season.episodes[0].file! });
        held.add(samePathKey(path));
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
  if (fixes.length === 0) return adoptOverflowFiles();
  const bySeries = new Map<string, SharedFileFix[]>();
  for (const f of fixes) bySeries.set(f.seriesId, [...(bySeries.get(f.seriesId) ?? []), f]);
  let detached = 0;
  const { recordSearchLog } = await import("@/lib/diagnostic/searchLog");
  const { withKeyLock } = await import("./locks");
  const key = (f: { seasonNumber: number; episodeNumber: number; path: string }) => `${f.seasonNumber}-${f.episodeNumber}|${samePathKey(f.path)}`;
  for (const [seriesId] of bySeries) {
    await withKeyLock(`series:${seriesId}`, async () => {
      // Re-planned on the library as it is NOW, under the series lock: an
      // import or a Plex link that landed since the first plan is never undone.
      const now = loadSeries();
      const still = [...planSharedFileFixes(now, diskSize), ...planForeignFolderFixes(now)].filter((f) => f.seriesId === seriesId);
      const series = getSeries(seriesId);
      if (!series || still.length === 0) return;
      const wanted = new Map(still.map((f) => [key(f), f]));
      const detachedEpisodes: string[] = [];
      const seasons = series.seasons.map((season) => ({
        ...season,
        episodes: season.episodes.map((ep) => {
          if (!ep.file?.path || !wanted.has(key({ seasonNumber: ep.seasonNumber, episodeNumber: ep.episodeNumber, path: ep.file.path }))) return ep;
          detachedEpisodes.push(`S${String(ep.seasonNumber).padStart(2, "0")}E${String(ep.episodeNumber).padStart(2, "0")}`);
          return detachForeignFile(ep);
        }),
      }));
      if (detachedEpisodes.length === 0) return;
      updateSeries(seriesId, { seasons });
      detached += detachedEpisodes.length;
      const owner = getSeries(still[0].ownerSeriesId);
      recordSearchLog("info", "library.shared_file", `${series.title} : ${detachedEpisodes.join(", ")} rendaient les fichiers de « ${owner?.title ?? still[0].ownerSeriesId} » — liens retirés`);
    });
  }
  return detached + await adoptOverflowFiles();
}

/** Applies planOverflowAdoptions. Returns the number of episodes that got their file. */
async function adoptOverflowFiles(): Promise<number> {
  const { loadSeries, getSeries, updateSeries } = await import("./store");
  const fs = await import("node:fs");
  const adoptions = planOverflowAdoptions(
    loadSeries(),
    (dir) => { try { return fs.readdirSync(dir); } catch { return []; } },
    (p) => { try { const st = fs.statSync(p); return st.isFile() ? st.size : null; } catch { return null; } },
  );
  if (adoptions.length === 0) return 0;
  const { recordSearchLog } = await import("@/lib/diagnostic/searchLog");
  let adopted = 0;
  for (const a of adoptions) {
    const series = getSeries(a.seriesId);
    if (!series) continue;
    let done = false;
    const seasons = series.seasons.map((season) => season.seasonNumber !== a.seasonNumber ? season : {
      ...season,
      episodes: season.episodes.map((ep) => {
        if (ep.episodeNumber !== a.episodeNumber || ep.file) return ep;
        done = true;
        return { ...ep, status: "available" as const, monitored: true, activeInfoHash: null, plexRatingKey: null, playbackSource: null,
          file: { ...a.template, path: a.path, diskPath: undefined, size: a.size, addedAt: Date.now() } };
      }),
    });
    if (!done) continue;
    updateSeries(series.id, { seasons });
    adopted++;
    recordSearchLog("info", "library.overflow_file", `${series.title} S${a.seasonNumber}E${a.episodeNumber} : « ${a.path.split("/").pop()} » (numérotation d'origine) rattaché`);
  }
  return adopted;
}
