import type { LibrarySeries } from "./types";
import { decodeLibraryRef } from "./types";
import { isFankaiId } from "@/lib/metadata/fankaiWikitext";

/**
 * The title the engine names a series' folder and files after. Two series
 * with the same title (the Fan-Kai « Dragon Ball Z Kaï » and the official
 * one) used to share one folder, and importing the second overwrote the
 * first one's files in place.
 *
 *   1. A series that already has imported files keeps their folder: its
 *      next episodes land next to the others.
 *   2. Otherwise a homonym in the library gets the year (Plex's own
 *      convention, « Title (2009) »), or the TMDb id when there is no year.
 *   3. Otherwise the plain title, as before.
 *
 * Plex then tells them apart too: a homonym folder ends with its TMDb id,
 * « Dragon Ball Z Kaï (2009) {tmdb-61709} », the id Plex matches on instead
 * of the name. A fan version (« Dragon Ball GT FAN-CUT ») always carries its
 * own Movviz id, which no TMDb show has: Plex leaves it unmatched instead of
 * taking it for the official series. The engine keeps that id in the folder
 * name only (splitPlexIdHint), never in the file names.
 */

function norm(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Folder of a file laid out as <root>/<series folder>/<season folder>/<file>. */
function seriesFolderOf(filePath: string): string | null {
  const parts = filePath.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts.length >= 3 ? parts[parts.length - 3] : null;
}

/**
 * The id Plex matches a fan version on, appended to its folder (« Dragon Ball
 * GT FAN-CUT {tmdb-1908270467} »): no TMDb show has it, so Plex leaves the
 * folder unmatched instead of taking it for the official series. Fan versions
 * only — renaming an official series' existing folder would make Plex re-add
 * its episodes and lose their watch state.
 */
export function fanVersionFolderSuffix(series: Pick<LibrarySeries, "tmdbId">): string {
  return isFankaiId(series.tmdbId) ? ` {tmdb-${series.tmdbId}}` : "";
}

export function seriesFolderTitle(series: LibrarySeries, allSeries: readonly LibrarySeries[]): string {
  if (isFankaiId(series.tmdbId)) return `${series.title}${fanVersionFolderSuffix(series)}`;
  const folders = new Map<string, number>();
  for (const season of series.seasons) {
    for (const ep of season.episodes) {
      if (!ep.lastImportedInfoHash || !ep.file?.path) continue;
      const folder = seriesFolderOf(ep.file.path);
      if (folder) folders.set(folder, (folders.get(folder) ?? 0) + 1);
    }
  }
  if (folders.size > 0) return [...folders].sort((a, b) => b[1] - a[1])[0][0];
  const key = norm(series.title);
  const homonym = allSeries.some((other) => other.id !== series.id && norm(other.title) === key);
  if (!homonym) return series.title;
  return series.year ? `${series.title} (${series.year}) {tmdb-${series.tmdbId}}` : `${series.title} {tmdb-${series.tmdbId}}`;
}

/** Title to send the engine for a library ref; `fallback` when the ref is not a known series. */
export async function engineSeriesTitle(libraryRef: string | null | undefined, fallback: string): Promise<string>;
export async function engineSeriesTitle(libraryRef: string | null | undefined, fallback: string | null): Promise<string | null>;
export async function engineSeriesTitle(libraryRef: string | null | undefined, fallback: string | null): Promise<string | null> {
  const ref = libraryRef ? decodeLibraryRef(libraryRef) : null;
  if (!ref || ref.kind === "movie") return fallback;
  const { loadSeries } = await import("./store");
  const all = loadSeries();
  const series = all.find((s) => s.id === ref.seriesId);
  return series ? seriesFolderTitle(series, all) : fallback;
}
