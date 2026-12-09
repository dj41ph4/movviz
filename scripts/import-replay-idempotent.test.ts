import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Les Sisters S02 (2026-12-09) : 26 fichiers pour 52 segments TMDb. L'import est
 * appliqué, puis la bibliothèque regroupe les segments en épisodes doubles. Le
 * moteur rejoue le même callback (réponse perdue, redémarrage) : le rejeu voyait
 * un conflit de remplacement, répondait 500, et le moteur réessayait toutes les
 * 5 s pour toujours. Un rejeu d'import déjà appliqué doit être acquitté tel quel.
 */
const config = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-replay-"));
process.env.MOVVIZ_CONFIG_DIR = config;
process.env.MOVVIZ_DATA_DIR = config;
const media = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-replay-media-"));
const realFetch = globalThis.fetch;
globalThis.fetch = (async (u: unknown) => {
  if (String(u).includes("/instances")) return new Response(JSON.stringify({ instances: [{ id: "series", category: "series", completedPath: media }] }));
  throw new Error("offline");
}) as typeof fetch;
test.after(() => { globalThis.fetch = realFetch; });

const { applyImportedFiles } = await import("../src/lib/library/applyImportedFiles.ts");
const { alreadyAppliedImport, libraryFilesImportedFrom } = await import("../src/lib/library/importRetry.ts");
const { addSeries, getSeries, updateSeries } = await import("../src/lib/library/store.ts");

const HASH = "29e0b232ddada432e821f95ec539d23a052767fa";
const p = (n: number) => path.join(media, "Les Sisters", "Saison 2", `Les Sisters - S02E${String(n).padStart(2, "0")}.mkv`);
const ep = (s: number, n: number) => ({ seasonNumber: s, episodeNumber: n, title: `T${n}`, airDate: "2020-01-01", monitored: true, status: "downloading" as const, file: null, activeInfoHash: s === 2 ? HASH : null, plexRatingKey: null });
const files = Array.from({ length: 26 }, (_, i) => ({ path: p(i + 1), season: 2, episode: i + 1, episodeEnd: null, quality: "WEB-DL", resolution: "1080p", videoCodec: "HEVC", audioCodec: null, hdr: null, source: null, size: 10 }));
const ref = { kind: "season" as const, seriesId: "sr_sisters", season: 2 };

test("rejeu d'un import de saison déjà appliqué puis regroupé en épisodes doubles : acquitté sans rien toucher", async () => {
  for (let n = 1; n <= 26; n++) { fs.mkdirSync(path.dirname(p(n)), { recursive: true }); fs.writeFileSync(p(n), "x".repeat(10)); }
  addSeries({
    id: "sr_sisters", tmdbId: 990001, imdbId: null, title: "Les Sisters", year: 2017, releaseDate: "2017-01-01", overview: "", posterPath: null, backdropPath: null,
    rating: 0, genres: [], tvStatus: "Returning Series", monitored: true, qualityProfileId: "default", addedAt: 1, plexRatingKey: null,
    seasons: [1, 2].map((s) => ({ seasonNumber: s, name: `Saison ${s}`, monitored: true, episodes: Array.from({ length: 52 }, (_, i) => ep(s, i + 1)) })),
  } as never);
  const first = await applyImportedFiles(ref, files, HASH);
  assert.equal(first.ok, true);
  // Regroupement en épisodes doubles, comme repairCombinedEpisodes le fait en prod.
  const sr = getSeries("sr_sisters")!;
  updateSeries("sr_sisters", { seasons: sr.seasons.map((se) => se.seasonNumber !== 2 ? se : { ...se, episodes: se.episodes.map((e) => {
    const i = Math.ceil(e.episodeNumber / 2);
    return { ...e, status: "available", file: se.episodes[i - 1].file, lastImportedInfoHash: HASH, combinedFile: { fileEpisodeNumber: i } };
  }) }) } as never);
  const before = JSON.stringify(getSeries("sr_sisters"));

  // Sans la garde de rejeu, c'est ce que la route appelait — et qui plantait.
  await assert.rejects(applyImportedFiles(ref, files, HASH), /shared_episode_file_replacement_unverified/);

  const replay = await alreadyAppliedImport(ref, files, HASH);
  assert.ok(replay, "le rejeu est reconnu comme déjà appliqué");
  assert.equal(replay!.length, 26);
  assert.equal(JSON.stringify(getSeries("sr_sisters")), before, "la bibliothèque n'est pas modifiée");
  for (let n = 1; n <= 26; n++) assert.equal(fs.existsSync(p(n)), true);
});

test("les fichiers d'un torrent ne sont listés qu'une fois, même quand un fichier couvre deux épisodes", async () => {
  const listed = await libraryFilesImportedFrom(ref, HASH);
  assert.equal(listed.length, 26);
  assert.equal(new Set(listed.map((f) => f.path)).size, 26);
});

test("un autre torrent, ou un fichier absent du disque, n'est jamais reconnu", async () => {
  assert.equal(await alreadyAppliedImport(ref, files, "f".repeat(40)), null, "autre infoHash");
  assert.deepEqual(await libraryFilesImportedFrom(ref, "f".repeat(40)), []);
  fs.rmSync(p(26));
  assert.equal(await alreadyAppliedImport(ref, files, HASH), null, "un fichier manque : l'import normal doit repasser");
  assert.equal((await libraryFilesImportedFrom(ref, HASH)).length, 25);
  assert.equal(await alreadyAppliedImport(ref, [], HASH), null, "un callback vide n'est pas un rejeu");
});
