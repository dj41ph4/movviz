import test from "node:test";
import assert from "node:assert/strict";
import { planSharedFileFixes, filesImportedElsewhere, fileInOwnFolder, physicalSuffixKey, detachForeignFile } from "../src/lib/library/sharedEpisodeFiles.ts";
import { mergeSeasonsOntoCurrent } from "../src/lib/library/mergeSeasons.ts";
import type { LibraryEpisode, LibrarySeason, LibrarySeries } from "../src/lib/library/types.ts";

function ep(season: number, episode: number, path: string | null, extra: Partial<LibraryEpisode> = {}): LibraryEpisode {
  return {
    seasonNumber: season, episodeNumber: episode, title: `Épisode ${episode}`, airDate: "2026-11-03", monitored: true,
    status: path ? "available" : "missing",
    file: path ? { path, quality: "2160p", resolution: "2160p", videoCodec: null, audioCodec: null, hdr: null, source: null, size: 1, addedAt: 1000 } : null,
    activeInfoHash: null, plexRatingKey: null, ...extra,
  } as LibraryEpisode;
}
function series(id: string, title: string, tmdbId: number, episodes: LibraryEpisode[]): LibrarySeries {
  return { id, title, tmdbId, year: 2026, seasons: [{ seasonNumber: 1, name: "Saison 1", monitored: true, episodes }] } as unknown as LibrarySeries;
}
const remariee = (n: number) => `/data/série/L'impératrice remariée/Saison 1/L'impératrice remariée - S01E0${n}.mkv`;

// 2026-11-29 et 11-30 : « L'Impératrice » (6 épisodes en S1) a tenu par Plex les fichiers
// des épisodes 1 à 6 de « L'impératrice remariée », qui perdait alors les siens.
test("a series never loses a file filed in its own folder to a homonym", () => {
  const own = series("rem", "L'impératrice remariée", 279246, [1, 2, 3, 4, 5, 6].map((n) => ep(1, n, remariee(n))));
  const homonym = series("imp", "L'Impératrice", 131488, [1, 2, 3, 4, 5, 6].map((n) => ep(1, n, remariee(n), { plexRatingKey: String(900 + n), lastImportedInfoHash: "old" })));
  const fixes = planSharedFileFixes([own, homonym]);
  assert.ok(fixes.every((f) => f.seriesId === "imp" && f.ownerSeriesId === "rem"));
  assert.equal(fixes.length, 6);
});

test("the own folder is recognised whatever the accents, case and apostrophes", () => {
  const own = series("rem", "L'impératrice remariée", 279246, []);
  assert.equal(fileInOwnFolder(own, "/data/série/L’IMPERATRICE REMARIEE/Saison 1/x.mkv"), true);
  assert.equal(fileInOwnFolder(own, "/data/série/L'Impératrice/Saison 1/x.mkv"), false);
  assert.equal(fileInOwnFolder(own, "/data/x.mkv"), false);
});

test("Plex never links a file that sits in another series' own folder", () => {
  const own = series("rem", "L'impératrice remariée", 279246, [ep(1, 1, remariee(1))]);
  const homonym = series("imp", "L'Impératrice", 131488, [ep(1, 1, null)]);
  const elsewhere = filesImportedElsewhere([own, homonym], "imp");
  assert.ok(elsewhere.has(physicalSuffixKey("/volume1/docker/plex/série/L'impératrice remariée/Saison 1/L'impératrice remariée - S01E01.mkv")));
  assert.equal(filesImportedElsewhere([own, homonym], "rem").size, 0);
});

test("a detached episode stays monitored", () => {
  assert.equal(detachForeignFile(ep(1, 1, remariee(1), { monitored: true })).monitored, true);
});

test("a write prepared from an old copy only applies the caller's own changes", () => {
  const snapshot: LibrarySeason[] = [{ seasonNumber: 1, name: "S1", monitored: true, episodes: [ep(1, 1, null), ep(1, 2, null), ep(1, 3, null)] }];
  // The caller links episode 3 only.
  const computed: LibrarySeason[] = [{ ...snapshot[0], episodes: [snapshot[0].episodes[0], snapshot[0].episodes[1], ep(1, 3, remariee(3))] }];
  // Meanwhile an import linked episode 1 and the user unmonitored episode 2.
  const current: LibrarySeason[] = [{ ...snapshot[0], episodes: [ep(1, 1, remariee(1)), ep(1, 2, null, { monitored: false }), ep(1, 3, null)] }];
  const merged = mergeSeasonsOntoCurrent(snapshot, computed, current);
  assert.equal(merged[0].episodes[0].file?.path, remariee(1));
  assert.equal(merged[0].episodes[1].monitored, false);
  assert.equal(merged[0].episodes[2].file?.path, remariee(3));
});

test("a stale change never overwrites an episode changed by someone else since", () => {
  const snapshot: LibrarySeason[] = [{ seasonNumber: 1, name: "S1", monitored: true, episodes: [ep(1, 1, remariee(1))] }];
  const computed: LibrarySeason[] = [{ ...snapshot[0], episodes: [ep(1, 1, null)] }];
  const current: LibrarySeason[] = [{ ...snapshot[0], episodes: [ep(1, 1, remariee(1), { lastImportedInfoHash: "new" })] }];
  assert.equal(mergeSeasonsOntoCurrent(snapshot, computed, current)[0].episodes[0].file?.path, remariee(1));
});
