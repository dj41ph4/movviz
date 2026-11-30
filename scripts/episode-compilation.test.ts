import test from "node:test";
import assert from "node:assert/strict";
import { AbstractBackend } from "../engine/src/backends/AbstractBackend.mjs";
import { isEpisodeRangeCompilation as engineIsCompilation, looseEpisodeNumbers } from "../engine/src/naming.mjs";
import { isEpisodeRangeCompilation, planCompilationFixes } from "../src/lib/library/compilationImports.ts";
import { isEpisodeCompilationRelease } from "../src/lib/library/decisionGuard.ts";
import type { LibraryEpisode, LibrarySeries } from "../src/lib/library/types.ts";

// Real JOYSTICK pack « Dragon Ball Z FUSION S09 x265 » (2026-11-30): five or
// six episodes per file; the first one was filed as S09E10 because of « 10bits ».
const fusion = [
  "Dragon.Ball.Z.FUSION.254-258.BluRay.FRENCH.1080p.x265.10bits-JOYSTICK.mkv",
  "Dragon.Ball.Z.FUSION.259-263.BluRay.FRENCH.1080p.x265.10bits-JOYSTICK.mkv",
  "Dragon.Ball.Z.FUSION.274-279.BluRay.FRENCH.1080p.x265.10bits-JOYSTICK.mkv",
];

const backend = Object.create(AbstractBackend.prototype);
backend.cfg = { id: "test", logTag: "test" };
const season9 = Array.from({ length: 38 }, (_, i) => ({ season: 9, episode: i + 1 }));

test("a FUSION compilation file matches no episode of its season", () => {
  for (const name of fusion) {
    const f = { name, path: `Dragon Ball Z FUSION S09 x265/${name}`, length: 1.4e9 };
    const hits = season9.filter((t) => backend._matchesEpisode(f, t, season9, null));
    assert.deepEqual(hits, [], name);
  }
});

test("technical numbers are never read as an episode number", () => {
  assert.deepEqual(looseEpisodeNumbers("Show.1080p.x265.10bits.AAC.2.0.mkv"), []);
  assert.deepEqual(looseEpisodeNumbers("Show 07 [ABCD1234].mkv"), [7]);
  assert.deepEqual(looseEpisodeNumbers("02 - Le donjon evolue.mkv"), [2]);
});

test("a loose-numbered single-file release still lands on its episode", () => {
  const f = { name: "02 - Le donjon evolue.mkv", path: "02 - Le donjon evolue.mkv", length: 3e8 };
  const targets = [{ season: 1, episode: 2 }];
  assert.equal(backend._matchesEpisode(f, targets[0], targets, null), true);
});

test("a two-episode file is not a compilation, three or more are", () => {
  for (const is of [engineIsCompilation, isEpisodeRangeCompilation]) {
    assert.equal(is("Show.01-02.1080p.mkv"), false);
    assert.equal(is("Dragon Ball Z 1989-1996 Integrale.mkv"), false);
    assert.equal(is("Show - 1 - 3.mkv"), false);
    for (const name of fusion) assert.equal(is(name), true, name);
  }
});

test("automatic series grab refuses FUSION releases, but not a series named so", () => {
  assert.equal(isEpisodeCompilationRelease("Dragon.Ball.Z.S09.FUSION.VFF.1080p.BluRay.AAC.2.0.x265-JOYSTICK", "Dragon Ball Z"), true);
  assert.equal(isEpisodeCompilationRelease("Dragon.Ball.Z.1989.INTEGRALE.MULTI.VFF.1080p.BluRay-Thebatou8652", "Dragon Ball Z"), false);
  assert.equal(isEpisodeCompilationRelease("Fusion.S01E01.1080p.WEB", "Fusion"), false);
  assert.equal(isEpisodeCompilationRelease("Confusion.S01E01.1080p.WEB", "Confusion"), false);
});

function ep(season: number, episode: number, size: number, extra: Partial<LibraryEpisode> = {}): LibraryEpisode {
  return {
    seasonNumber: season, episodeNumber: episode, title: `Épisode ${episode}`, airDate: "1995-05-03", monitored: true, status: "available",
    file: { path: `/data/série/Dragon Ball Z/Saison 9/Dragon Ball Z - S09E${String(episode).padStart(2, "0")}.mkv`, quality: "1080p", resolution: "1080p", videoCodec: null, audioCodec: null, hdr: null, source: null, size, addedAt: 1 },
    activeInfoHash: null, plexRatingKey: "1821969", ...extra,
  } as LibraryEpisode;
}

test("an imported compilation is found back through its torrent file of the same size", () => {
  const dbz = { id: "dbz", title: "Dragon Ball Z", tmdbId: 12971, seasons: [{ seasonNumber: 9, episodes: [
    ep(9, 10, 1383309212, { lastImportedInfoHash: "55cf" }),
    ep(9, 36, 400000000, { lastImportedInfoHash: "other" }),
    ep(9, 37, 400000001, { lastImportedInfoHash: "55cf", combinedFile: { fileEpisodeNumber: 1, firstEpisodeNumber: 37, lastEpisodeNumber: 39 } }),
  ] }] } as unknown as LibrarySeries;
  const files = (h: string) => h === "55cf"
    ? [{ name: fusion[0], length: 1383309212 }, { name: fusion[1], length: 400000001 }]
    : [{ name: "Dragon Ball Z - 290.mkv", length: 400000000 }];
  const fixes = planCompilationFixes([dbz], files);
  assert.deepEqual(fixes.map((f) => `S${f.seasonNumber}E${f.episodeNumber}`), ["S9E10"]);
  assert.equal(fixes[0].sourceName, fusion[0]);
});

test("an unknown torrent or an ambiguous size changes nothing", () => {
  const dbz = { id: "dbz", title: "Dragon Ball Z", tmdbId: 12971, seasons: [{ seasonNumber: 9, episodes: [ep(9, 10, 5, { lastImportedInfoHash: "55cf" })] }] } as unknown as LibrarySeries;
  assert.deepEqual(planCompilationFixes([dbz], () => null), []);
  assert.deepEqual(planCompilationFixes([dbz], () => [{ name: fusion[0], length: 5 }, { name: fusion[1], length: 5 }]), []);
});

test("a season search never flips an episode another download already took", async () => {
  const { searchFlipAllowed } = await import("../src/lib/library/autoGrabSeries.ts");
  const e = (status: string) => ({ status } as unknown as LibraryEpisode);
  assert.equal(searchFlipAllowed(e("downloading"), { status: "searching" }), false);
  assert.equal(searchFlipAllowed(e("missing"), { status: "searching" }), true);
  assert.equal(searchFlipAllowed(e("downloading"), { status: "missing" }), false);
});

test("a pack never gives a file of another franchise series", async () => {
  const { isForeignFranchiseFile } = await import("../engine/src/naming.mjs");
  assert.equal(isForeignFranchiseFile("Dragon.Ball.INTEGRALE.DB.DBZ.GT/Dragon Ball Z/Saison 1/Dragon Ball Z - S01E01.mkv", "Dragon Ball"), true);
  assert.equal(isForeignFranchiseFile("Dragon.Ball.INTEGRALE.DB.DBZ.GT/Dragon Ball/Saison 1/Dragon Ball - S01E01.mkv", "Dragon Ball"), false);
  assert.equal(isForeignFranchiseFile("Dragon Ball Z 1989-1996 [30Th Anniversary] REMASTERED Intégral (291EP) NC MULTI 1080p/001 Un mystérieux guerrier.mkv", "Dragon Ball Z"), false);
  assert.equal(isForeignFranchiseFile("Dragon Ball Kai/Dragon Ball Kai - 001.mkv", "Dragon Ball Z Kaï"), false);
  assert.equal(isForeignFranchiseFile("Dragon Ball GT FAN-CUT/Dragon Ball GT FAN-CUT - 01.mkv", "Dragon Ball GT FAN-CUT {tmdb-1908270467}"), false);
  assert.equal(isForeignFranchiseFile("Pack/Dragon Ball GT/Dragon Ball GT - S01E01.mkv", "Dragon Ball GT FAN-CUT {tmdb-1908270467}"), true);
  assert.equal(isForeignFranchiseFile("Breaking.Bad.S01/Breaking Bad - S01E01.mkv", "Breaking Bad"), false);
});

test("« Fusions » is a compilation too", () => {
  assert.equal(isEpisodeCompilationRelease("Dragon.Ball.Z.Fusions.Integrale.MULTi", "Dragon Ball Z"), true);
});

test("a fan version's ranged part is never taken for a compilation import", () => {
  const fanCut = { id: "fc", title: "Dragon Ball GT FAN-CUT", tmdbId: 1908270467, seasons: [{ seasonNumber: 1, episodes: [ep(1, 1, 900000000, { lastImportedInfoHash: "d42f" })] }] } as unknown as LibrarySeries;
  assert.deepEqual(planCompilationFixes([fanCut], () => [{ name: "Dragon Ball GT FAN-CUT - 01 - Saga Baby (Ep 1-16) [1080p].mkv", length: 900000000 }]), []);
});

test("a search that finds nothing leaves a downloading or available episode alone", async () => {
  const { searchFlipAllowed } = await import("../src/lib/library/autoGrabSeries.ts");
  const e = (status: string) => ({ status } as unknown as LibraryEpisode);
  assert.equal(searchFlipAllowed(e("downloading"), { status: "missing" }), false);
  assert.equal(searchFlipAllowed(e("available"), { status: "missing" }), false);
  assert.equal(searchFlipAllowed(e("searching"), { status: "missing" }), true);
});
