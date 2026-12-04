import type { LibrarySeason } from "./types";

/**
 * Applies to the library AS IT IS NOW only the episodes a caller actually
 * changed, from a series read before an `await` (a Plex call, a file move on
 * the NAS). Rewriting the whole old copy undid whatever landed meanwhile — an
 * import, a re-link, a monitoring change.
 *
 * Per episode:
 * - not changed by the caller (same object as in its snapshot) → the current one;
 * - changed by the caller, untouched since the snapshot → the caller's version;
 * - changed by the caller AND by someone else since → the current one: the
 *   newer state wins, the caller's stale decision is dropped.
 * Seasons or episodes that only exist on one side keep the current library.
 */
export function mergeSeasonsOntoCurrent(
  snapshot: readonly LibrarySeason[],
  computed: readonly LibrarySeason[],
  current: readonly LibrarySeason[],
): LibrarySeason[] {
  const key = (s: number, e: number) => `${s}:${e}`;
  const before = new Map<string, unknown>();
  for (const season of snapshot) for (const ep of season.episodes) before.set(key(season.seasonNumber, ep.episodeNumber), ep);
  const mine = new Map<string, LibrarySeason["episodes"][number]>();
  for (const season of computed) {
    for (const ep of season.episodes) {
      const k = key(season.seasonNumber, ep.episodeNumber);
      if (before.get(k) !== ep) mine.set(k, ep);
    }
  }
  if (mine.size === 0) return current as LibrarySeason[];
  return current.map((season) => ({
    ...season,
    episodes: season.episodes.map((ep) => {
      const k = key(season.seasonNumber, ep.episodeNumber);
      const changed = mine.get(k);
      if (!changed) return ep;
      const old = before.get(k);
      const untouchedSince = old === ep || JSON.stringify(old) === JSON.stringify(ep);
      return untouchedSince ? changed : ep;
    }),
  }));
}
