import test from "node:test";
import assert from "node:assert/strict";
import { planSharedFileFixes, detachForeignFile, filesImportedElsewhere, physicalSuffixKey } from "../src/lib/library/sharedEpisodeFiles.ts";
import { seriesFolderTitle } from "../src/lib/library/seriesFolderTitle.ts";
import type { LibraryEpisode, LibrarySeries } from "../src/lib/library/types.ts";

function ep(season: number, episode: number, path: string | null, extra: Partial<LibraryEpisode> = {}): LibraryEpisode {
  return {
    seasonNumber: season, episodeNumber: episode, title: `Épisode ${episode}`, airDate: "1996-02-07", monitored: true,
    status: path ? "available" : "missing",
    file: path ? { path, quality: "720p", resolution: "720p", videoCodec: null, audioCodec: null, hdr: null, source: null, size: 1, addedAt: 1000 } : null,
    activeInfoHash: null, plexRatingKey: null, ...extra,
  } as LibraryEpisode;
}
function series(id: string, title: string, tmdbId: number, year: number | null, episodes: LibraryEpisode[]): LibrarySeries {
  return { id, title, tmdbId, year, seasons: [{ seasonNumber: 1, name: "Saison 1", monitored: true, episodes }] } as unknown as LibrarySeries;
}
const fan = (n: number) => `/data/série/Dragon Ball GT FAN-CUT/Saison 1/Dragon Ball GT FAN-CUT - S01E0${n}.mkv`;

// 2026-11-29: Plex filed the FAN-CUT folder under the official Dragon Ball GT
// and its sync linked the 5 fan files to the official episodes 1–5.
test("the series Movviz imported a file into keeps it, the one Plex linked it to lets go", () => {
  const official = series("gt", "Dragon Ball GT", 12697, 1996, [1, 2, 3, 4, 5].map((n) => ep(1, n, fan(n), { plexRatingKey: `18162${n}` })).concat(ep(1, 6, null)));
  const fanCut = series("fc", "Dragon Ball GT FAN-CUT", 1908270467, 2023, [1, 2, 3, 4, 5].map((n) => ep(1, n, fan(n), { lastImportedInfoHash: "d42f" })));
  const fixes = planSharedFileFixes([official, fanCut]);
  assert.equal(fixes.length, 5);
  assert.ok(fixes.every((f) => f.seriesId === "gt" && f.ownerSeriesId === "fc"));
});

test("without any import, the single series Plex linked the file to owns it", () => {
  const p = "/data/série/Spider-Noir/Saison 1/Spider-Noir - S01E01.mkv";
  const noir = series("noir", "Spider-Noir", 220102, 2026, [ep(1, 1, p, { plexRatingKey: "9" })]);
  const man = series("man", "Spider-Man, l'Homme-Araignée", 888, 1994, [ep(1, 1, p)]);
  assert.deepEqual(planSharedFileFixes([noir, man]).map((f) => [f.seriesId, f.ownerSeriesId]), [["man", "noir"]]);
});

test("two imports of one path: the latest is the copy on disk and wins", () => {
  const p = "/data/série/Dragon Ball Z Kaï/Saison 1/Dragon Ball Z Kaï - S01E01.mkv";
  const fanKai = series("fk", "Dragon Ball Z Kaï", 1942422550, 2023, [ep(1, 1, p, { lastImportedInfoHash: "a" })]);
  const officialEp = ep(1, 1, p, { lastImportedInfoHash: "b" });
  officialEp.file!.addedAt = 2000;
  const official = series("off", "Dragon Ball Z Kaï", 61709, 2009, [officialEp]);
  assert.deepEqual(planSharedFileFixes([fanKai, official]).map((f) => f.seriesId), ["fk"]);
});

test("no clear owner: nothing is touched", () => {
  const p = "/data/série/Top Boy/Saison 1/Top Boy - S01E01.mkv";
  const a = series("a", "Top Boy", 93544, 2019, [ep(1, 1, p, { plexRatingKey: "1" })]);
  const b = series("b", "Top Boy", 41889, 2011, [ep(1, 1, p, { plexRatingKey: "2" })]);
  assert.deepEqual(planSharedFileFixes([a, b]), []);
  const c = series("c", "Top Boy", 1, 2011, [ep(1, 1, p)]);
  const d = series("d", "Top Boy", 2, 2019, [ep(1, 1, p)]);
  assert.deepEqual(planSharedFileFixes([c, d]), []);
});

test("one series holding a file on two episodes (double episode) is normal", () => {
  const p = "/data/série/X/Saison 1/X - S01E01-E02.mkv";
  assert.deepEqual(planSharedFileFixes([series("x", "X", 1, 2000, [ep(1, 1, p), ep(1, 2, p)])]), []);
});

test("paths compare whatever the case and slashes", () => {
  const a = series("a", "Au fil des années", 260592, 2024, [ep(1, 1, "/data/série/Au fil des années/Saison 1/Au fil des années - S01E01.mkv", { plexRatingKey: "1" })]);
  const b = series("b", "Au Fil des Jours", 2191, 2000, [ep(1, 1, "\\data\\série\\au fil des années\\saison 1\\au fil des années - s01e01.mkv")]);
  assert.deepEqual(planSharedFileFixes([a, b]).map((f) => f.seriesId), ["b"]);
});

test("a detached episode has no file and keeps the user's monitoring", () => {
  const out = detachForeignFile(ep(1, 1, fan(1), { plexRatingKey: "1", playbackSource: "movviz", lastImportedInfoHash: "x" }));
  assert.equal(out.file, null);
  assert.equal(out.plexRatingKey, null);
  assert.equal(out.lastImportedInfoHash, null);
  assert.equal(out.monitored, true);
  assert.equal(out.status, "missing");
});

test("the Plex sync skips a file imported into another series, seen through Plex's own mount", () => {
  const fanCut = series("fc", "Dragon Ball GT FAN-CUT", 1, 2023, [ep(1, 1, fan(1), { lastImportedInfoHash: "d42f" })]);
  const official = series("gt", "Dragon Ball GT", 12697, 1996, [ep(1, 1, null)]);
  const elsewhere = filesImportedElsewhere([fanCut, official], "gt");
  assert.ok(elsewhere.has(physicalSuffixKey("/volume1/media/série/Dragon Ball GT FAN-CUT/Saison 1/Dragon Ball GT FAN-CUT - S01E01.mkv")));
  assert.equal(filesImportedElsewhere([fanCut, official], "fc").size, 0, "its own imports never block a series");
});

test("homonyms get their year in the folder name; a series with files keeps its folder", () => {
  const officialWithFiles = series("off", "Dragon Ball Z Kaï", 61709, 2009, [ep(1, 1, "/data/série/Dragon Ball Z Kaï/Saison 1/Dragon Ball Z Kaï - S01E01.mkv", { lastImportedInfoHash: "b" })]);
  const fanKai = series("fk", "Dragon Ball Z Kaï", 1942422550, 2023, [ep(1, 1, null)]);
  const all = [officialWithFiles, fanKai];
  assert.equal(seriesFolderTitle(officialWithFiles, all), "Dragon Ball Z Kaï");
  assert.equal(seriesFolderTitle(series("h", "Dragon Ball Z Kaï", 77, 2023, []), all), "Dragon Ball Z Kaï (2023) {tmdb-77}");
  assert.equal(seriesFolderTitle(fanKai, all), "Dragon Ball Z Kaï {tmdb-1942422550}", "a fan version always carries its own id");
  assert.equal(seriesFolderTitle(series("gt", "Dragon Ball GT", 12697, 1996, []), all), "Dragon Ball GT", "no homonym: unchanged");
  assert.equal(seriesFolderTitle(series("n", "Dragon Ball Z Kaï", 5, null, []), all), "Dragon Ball Z Kaï {tmdb-5}");
  assert.equal(seriesFolderTitle(series("fc", "Dragon Ball GT FAN-CUT", 1908270467, 2023, [ep(1, 1, fan(1), { lastImportedInfoHash: "d" })]), all), "Dragon Ball GT FAN-CUT {tmdb-1908270467}", "Plex must not take the fan cut for the official Dragon Ball GT");
});

test("the engine keeps the Plex id in the folder, never in the file names", async () => {
  const { splitPlexIdHint } = await import("../engine/src/naming.mjs");
  assert.deepEqual(splitPlexIdHint("Dragon Ball GT FAN-CUT {tmdb-1908270467}"), { title: "Dragon Ball GT FAN-CUT", hint: "{tmdb-1908270467}" });
  assert.deepEqual(splitPlexIdHint("Dragon Ball Z Kaï (2009) {tmdb-61709}"), { title: "Dragon Ball Z Kaï (2009)", hint: "{tmdb-61709}" });
  assert.deepEqual(splitPlexIdHint("Dragon Ball GT"), { title: "Dragon Ball GT", hint: null });
  assert.deepEqual(splitPlexIdHint(null), { title: null, hint: null });
});

// 2026-11-29: the official Dragon Ball Z Kaï import rewrote the Fan-Kai S01E01
// at the same path but kept the first arrival date: the date picked the
// Fan-Kai record. The size on disk is what tells the real copy.
test("the holder whose size is the file on disk wins, whatever the dates", () => {
  const p = "/data/série/Dragon Ball Z Kaï/Saison 1/Dragon Ball Z Kaï - S01E01.mkv";
  const fanEp = ep(1, 1, p, { lastImportedInfoHash: "fan" });
  fanEp.file!.size = 541566419; fanEp.file!.addedAt = 3000;
  const offEp = ep(1, 1, p, { lastImportedInfoHash: "off" });
  offEp.file!.size = 452000000; offEp.file!.addedAt = 1000;
  const all = [series("fk", "Dragon Ball Z Kaï", 1942422550, 2023, [fanEp]), series("off", "Dragon Ball Z Kaï", 61709, 2009, [offEp])];
  assert.deepEqual(planSharedFileFixes(all, () => 452000000).map((f) => f.seriesId), ["fk"]);
  assert.deepEqual(planSharedFileFixes(all, () => null).map((f) => f.seriesId), ["off"], "disk unreadable: the import date decides, as before");
});

test("the rename gives a fan version its Plex id, never an official series", async () => {
  const { fanVersionFolderSuffix } = await import("../src/lib/library/seriesFolderTitle.ts");
  assert.equal(fanVersionFolderSuffix({ tmdbId: 1908270467 }), " {tmdb-1908270467}");
  assert.equal(fanVersionFolderSuffix({ tmdbId: 12697 }), "", "official Dragon Ball GT keeps its folder and its Plex watch state");
});

test("renaming a one-season series replaces its folder instead of nesting into it", async () => {
  const path = (await import("node:path")).posix;
  const { renameSeriesRoots } = await import("../src/lib/library/renameExec.ts");
  const eps = [1, 2, 3].map((n) => `/data/série/Dragon Ball GT FAN-CUT/Saison 1/Dragon Ball GT FAN-CUT - S01E0${n}.mkv`);
  assert.deepEqual(renameSeriesRoots(path, eps, "Dragon Ball GT FAN-CUT {tmdb-1908270467}"), { seriesRoot: "/data/série/Dragon Ball GT FAN-CUT", base: "/data/série" });
  // The nested layout the old rename left (2026-11-30) climbs back to the library level.
  const nested = eps.map((e) => e.replace("FAN-CUT/Saison", "FAN-CUT/Dragon Ball GT FAN-CUT {tmdb-1908270467}/Saison"));
  assert.equal(renameSeriesRoots(path, nested, "Dragon Ball GT FAN-CUT {tmdb-1908270467}").base, "/data/série");
  // Several seasons: unchanged behaviour.
  const multi = ["/data/série/Dark/Saison 1/Dark - S01E01.mkv", "/data/série/Dark/Saison 2/Dark - S02E01.mkv"];
  assert.deepEqual(renameSeriesRoots(path, multi, "Dark"), { seriesRoot: "/data/série/Dark", base: "/data/série" });
  // A flat show folder whose name starts like a season word is never climbed out of.
  const flat = ["/data/série/Series of Unfortunate Events/ep1.mkv", "/data/série/Series of Unfortunate Events/ep2.mkv"];
  assert.deepEqual(renameSeriesRoots(path, flat, "Les Désastreuses Aventures"), { seriesRoot: "/data/série/Series of Unfortunate Events", base: "/data/série" });
});

// 2026-11-30: Dragon Ball Z S1E14–26 held « Dragon Ball/Saison 1 » files that
// no other series held, so the shared-path rule never saw them.
test("a file in another series' own folder goes back to it, only without any proof of ownership", async () => {
  const { planForeignFolderFixes } = await import("../src/lib/library/sharedEpisodeFiles.ts");
  const db = series("db", "Dragon Ball", 12609, 1986, [ep(1, 1, "/data/série/Dragon Ball/Saison 1/Dragon Ball - S01E01.mkv", { plexRatingKey: "1" })]);
  const dbz = series("dbz", "Dragon Ball Z", 12971, 1989, [
    ep(1, 14, "/data/série/Dragon Ball/Saison 1/Dragon Ball - S01E14.mkv"),
    ep(1, 15, "/data/série/Dragon Ball/Saison 1/Dragon Ball - S01E15.mkv", { plexRatingKey: "9" }),
    ep(1, 16, "/data/série/Dragon Ball/Saison 1/Dragon Ball - S01E16.mkv", { lastImportedInfoHash: "h" }),
    ep(1, 1, "/data/série/Dragon Ball Z/Saison 1/Dragon Ball Z - S01E01.mkv"),
  ]);
  assert.deepEqual(planForeignFolderFixes([db, dbz]).map((f) => `${f.seriesId}:${f.seasonNumber}x${f.episodeNumber}→${f.ownerSeriesId}`), ["dbz:1x14→db"],
    "linked by Plex or imported by Movviz: kept; in its own folder: kept");
});

test("anthologies, flat layouts and ambiguous folder names are never touched", async () => {
  const { planForeignFolderFixes } = await import("../src/lib/library/sharedEpisodeFiles.ts");
  const monster = series("m", "Monster", 30981, 2004, []);
  const edGein = series("eg", "Monstre : L'Histoire d'Ed Gein", 286801, 2025, [ep(3, 1, "/data/série/Monster (2022)/Saison 3/Monster - S03E01.mkv")]);
  const flat = series("f", "Chance", 66912, 2016, [ep(1, 1, "/data/série/Dark - S01E01.mkv")]);
  const dark = series("d", "Dark", 70523, 2017, []);
  const twoDarks = series("d2", "Dark", 1, 2000, []);
  const darkMatter = series("dm", "Dark Matter", 196322, 2024, [ep(1, 1, "/data/série/Dark/Saison 1/Dark - S01E01.mkv")]);
  assert.deepEqual(planForeignFolderFixes([monster, edGein, flat, dark]), [], "anthology season and flat layout stay");
  assert.deepEqual(planForeignFolderFixes([dark, darkMatter]).map((f) => f.seriesId), ["dm"]);
  assert.deepEqual(planForeignFolderFixes([dark, twoDarks, darkMatter]), [], "two series named Dark: no owner, nothing moves");
});
