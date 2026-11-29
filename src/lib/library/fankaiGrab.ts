import { matchFankaiRelease, type FankaiEntry } from "@/lib/metadata/fankai";
import { isFankaiId } from "@/lib/metadata/fankaiWikitext";
import { fanReleaseName, normalizeTitle } from "@/lib/library/matching";
import { getSeriesByTmdbId } from "@/lib/library/store";
import type { LibraryRef, LibrarySeries } from "@/lib/library/types";

/**
 * A fan version can bear the exact name of an official series: the Fan-Kai
 * « Dragon Ball Z Kaï » and Toei's « Dragon Ball Z Kai » (2009). A release
 * picked from that official series' own fiche is the official one — relinking
 * it to the fan fiche sent a 159-episode Blu-ray intégrale to a 3-part fan
 * version (confirmed live, 2026-11-29).
 */
export function isOfficialHomonym(
  current: Pick<LibrarySeries, "tmdbId" | "title" | "originalTitle" | "aliases"> | null,
  entry: Pick<FankaiEntry, "title" | "aliases">,
): boolean {
  if (!current || isFankaiId(current.tmdbId)) return false;
  const fanNames = new Set([entry.title, ...entry.aliases].map((n) => normalizeTitle(fanReleaseName(n))).filter(Boolean));
  return [current.title, current.originalTitle ?? "", ...(current.aliases ?? [])]
    .some((n) => !!n && fanNames.has(normalizeTitle(n)));
}

/**
 * A release picked in an indexer search that is a Fan-Kai version (« Death
 * Note Kaï - 03 - Second Kira », « Bleach Yabai Intégrale ») belongs to that
 * version's own fiche, whatever fiche or search it was picked from: its parts
 * are not the episodes of the series it is cut from. The version is added to
 * the library when it is not there yet (without an automatic search — the
 * person just chose the release), and the grab is tied to the part the name
 * gives, or to the whole version for a pack.
 *
 * Null when the name is no Fan-Kai version the wiki knows, or when the grab
 * already targets that version.
 */
export async function linkFankaiRelease(
  releaseTitle: string,
  current: LibrarySeries | null,
): Promise<{ series: LibrarySeries; ref: LibraryRef } | null> {
  const match = matchFankaiRelease(releaseTitle);
  if (!match) return null;
  const { entry, part } = match;
  if (isOfficialHomonym(current, entry)) return null;
  let series = getSeriesByTmdbId(entry.id);
  if (!series) {
    const { addSeriesToLibrary } = await import("@/lib/library/autoGrabSeries");
    const added = await addSeriesToLibrary(entry.id, current?.qualityProfileId, undefined, { skipSearch: true });
    if (!("series" in added) || !added.series) return null;
    series = added.series;
  }
  if (current?.id === series.id) return null;
  const hasPart = part != null && series.seasons.some((s) => s.seasonNumber === 1 && s.episodes.some((e) => e.episodeNumber === part));
  return {
    series,
    ref: hasPart ? { kind: "episode", seriesId: series.id, season: 1, episode: part! } : { kind: "series", seriesId: series.id },
  };
}
