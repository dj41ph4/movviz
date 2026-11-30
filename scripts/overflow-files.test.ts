import test from "node:test";
import assert from "node:assert/strict";
import { planOverflowAdoptions } from "../src/lib/library/sharedEpisodeFiles.ts";
import type { LibraryEpisode, LibrarySeries } from "../src/lib/library/types.ts";

function ep(season: number, episode: number, path: string | null, size = 300_000_000, extra: Partial<LibraryEpisode> = {}): LibraryEpisode {
  return {
    seasonNumber: season, episodeNumber: episode, title: `Épisode ${episode}`, airDate: "1986-05-28", monitored: true,
    status: path ? "available" : "missing",
    file: path ? { path, quality: "1080p", resolution: "1080p", videoCodec: "hevc", audioCodec: null, hdr: null, source: null, size, addedAt: 1 } : null,
    activeInfoHash: null, plexRatingKey: null, ...extra,
  } as LibraryEpisode;
}
function series(id: string, title: string, tmdbId: number, seasons: Array<[number, LibraryEpisode[]]>): LibrarySeries {
  return { id, title, tmdbId, year: 1986, seasons: seasons.map(([n, episodes]) => ({ seasonNumber: n, monitored: true, episodes })) } as unknown as LibrarySeries;
}

test("a season folder numbered past the season's end feeds the next season in absolute order", () => {
  const dir = "/data/série/Dragon Ball/Saison 1";
  const s1 = Array.from({ length: 13 }, (_, i) => ep(1, i + 1, `${dir}/Dragon Ball - S01E${String(i + 1).padStart(2, "0")}.mkv`));
  const s2 = Array.from({ length: 15 }, (_, i) => ep(2, i + 1, i < 13 ? null : `/data/série/Dragon Ball/Saison 2/Dragon Ball - S02E${i + 1}.mkv`));
  const db = series("db", "Dragon Ball", 12609, [[1, s1], [2, s2]]);
  const listing = [...s1.map((e) => e.file!.path.split("/").pop()!), ...Array.from({ length: 13 }, (_, i) => `Dragon Ball - S01E${i + 14}.mkv`)];
  const adoptions = planOverflowAdoptions([db], (d) => (d === dir ? listing : []), () => 276133218);
  assert.deepEqual(adoptions.map((a) => `S${a.seasonNumber}E${a.episodeNumber} ← ${a.path.split("/").pop()}`),
    Array.from({ length: 13 }, (_, i) => `S2E${i + 1} ← Dragon Ball - S01E${i + 14}.mkv`));
});

test("no adoption when the season is incomplete, the target has a file or the file is held", () => {
  const dir = "/data/série/X/Saison 1";
  const s1 = [ep(1, 1, `${dir}/X - S01E01.mkv`), ep(1, 2, null)];
  const x = series("x", "X", 9, [[1, s1], [2, [ep(2, 1, null)]]]);
  assert.deepEqual(planOverflowAdoptions([x], () => ["X - S01E03.mkv"], () => 1), []);
  const full = series("y", "Y", 10, [[1, [ep(1, 1, `${dir}/Y - S01E01.mkv`)]], [2, [ep(2, 1, "/data/série/Y/Saison 2/Y - S02E01.mkv"), ep(2, 2, null)]]]);
  assert.deepEqual(planOverflowAdoptions([full], () => ["Y - S01E02.mkv"], () => 1), []);
  const heldElsewhere = series("z", "Z", 11, [[1, [ep(1, 1, `${dir}/Z - S01E01.mkv`)]], [2, [ep(2, 1, null)]]]);
  const holder = series("h", "H", 12, [[1, [ep(1, 1, `${dir}/Z - S01E02.mkv`)]]]);
  assert.deepEqual(planOverflowAdoptions([heldElsewhere, holder], () => ["Z - S01E02.mkv"], () => 1), []);
});

test("a stray number past the season's end is never adopted", () => {
  const dir = "/data/série/W/Saison 1";
  const w = series("w", "W", 13, [[1, [ep(1, 1, `${dir}/W - S01E01.mkv`), ep(1, 2, `${dir}/W - S01E02.mkv`)]], [2, [ep(2, 1, null), ep(2, 2, null), ep(2, 3, null)]]]);
  assert.deepEqual(planOverflowAdoptions([w], () => ["W - S01E04.mkv"], () => 1), []);
  assert.deepEqual(planOverflowAdoptions([w], () => ["W - S01E03.mkv", "W - S01E05.mkv"], () => 1), []);
  assert.equal(planOverflowAdoptions([w], () => ["W - S01E03.mkv", "W - S01E04.mkv"], () => 1).length, 2);
});
