import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// « Télécharger ce que tu as déjà importé » : the titles of an imported
// Netflix history that Movviz doesn't hold yet, rebuilt from the watch
// ledger — so an import made long ago (Téa's) is offered too.
const config = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-netflix-missing-"));
process.env.MOVVIZ_CONFIG_DIR = config;
process.env.MOVVIZ_DATA_DIR = config;
process.env.MOVVIZ_TMDB_API_KEY = "test-key";

const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const movie = url.pathname.match(/^\/3\/movie\/(\d+)$/);
  if (movie) return Number(movie[1]) === 404 ? json({}, 404) : json({ id: Number(movie[1]), title: `Film ${movie[1]}`, release_date: "2021-05-01", poster_path: `/m${movie[1]}.jpg`, genres: [] });
  const tv = url.pathname.match(/^\/3\/tv\/(\d+)$/);
  if (tv) return json({ id: Number(tv[1]), name: `Série ${tv[1]}`, first_air_date: "2019-01-01", poster_path: `/s${tv[1]}.jpg`, genres: [], seasons: [] });
  return json({}, 404);
}) as typeof fetch;
// The approved titles queue their search in the job queue, which keeps the
// process alive: leave once every test has reported (same as
// job-queue-stuck-lane.test.ts; process.exit() keeps the failure code).
test.after(() => { globalThis.fetch = realFetch; setImmediate(() => process.exit()); });

const { setWatchedMovies, setWatchedEpisodes } = await import("../src/lib/plex/watchStore.ts");
const { addMovie } = await import("../src/lib/library/store.ts");
const { addRequest } = await import("../src/lib/requests/store.ts");
const { addToBlocklist } = await import("../src/lib/blocklist/store.ts");
const { importedTitles, missingImportedTitles } = await import("../src/lib/netflix/missingTitles.ts");

const TEA = "u_tea";
const day = (n: number) => Date.UTC(2025, 0, 1) + n * 86_400_000;

// Téa's old Netflix import.
setWatchedMovies(TEA, [101], true, "Film importé", day(1), "external_import");
setWatchedMovies(TEA, [102], true, "Déjà dans Movviz", day(2), "external_import");
setWatchedMovies(TEA, [103], true, "Déjà demandé", day(3), "external_import");
setWatchedMovies(TEA, [104], true, "Bloqué", day(4), "external_import");
setWatchedMovies(TEA, [404], true, "Disparu de TMDb", day(5), "external_import");
setWatchedEpisodes(TEA, [
  { tmdbId: 201, season: 1, episode: 1, watchedAt: day(6) },
  { tmdbId: 201, season: 1, episode: 2, watchedAt: day(7) },
] as never, true, "Série importée", "external_import");
// Watched in Movviz itself, and someone else's import: never offered to Téa.
setWatchedMovies(TEA, [105], true, "Vu dans Movviz", day(8), "movviz_manual");
setWatchedMovies("u_other", [106], true, "Import d'un autre", day(9), "external_import");

addMovie({ id: "mv_102", tmdbId: 102, title: "Déjà dans Movviz", year: 2021, status: "available", monitored: true } as never);
addRequest({ id: "req_103", userId: "u_other", username: "autre", type: "movie", tmdbId: 103, title: "Déjà demandé", year: 2021, posterPath: null, overview: "", rating: 0, status: "declined", createdAt: 1, decidedAt: 2, decidedBy: "admin" });
addToBlocklist({ id: "bl_104", type: "movie", tmdbId: 104, title: "Bloqué", year: null, posterPath: null, reason: "", blockedBy: "admin", blockedAt: 1 });

test("the ledger keeps every imported title, an episode standing for its series", () => {
  const keys = importedTitles(TEA).map((x) => `${x.type}:${x.tmdbId}`).sort();
  assert.deepEqual(keys, ["movie:101", "movie:102", "movie:103", "movie:104", "movie:404", "series:201"]);
});

test("only titles Movviz doesn't hold, nobody asked for and that still exist are offered, latest first", async () => {
  const missing = await missingImportedTitles(TEA);
  assert.deepEqual(missing.map((x) => `${x.type}:${x.tmdbId}`), ["series:201", "movie:101"]);
  assert.equal(missing[1].title, "Film 101");
  assert.equal(missing[1].posterPath, "/m101.jpg");
  assert.equal(missing[0].year, 2019);
});

test("someone without an import is offered nothing", async () => {
  assert.deepEqual(await missingImportedTitles("u_nobody"), []);
});

test("an admin sending Téa's titles: requests in her name, approved at once, added to the library", async () => {
  const { startMissingRequestJob, getMissingRequestJob } = await import("../src/lib/netflix/missingTitles.ts");
  const { loadRequests } = await import("../src/lib/requests/store.ts");
  const { getMovieByTmdbId } = await import("../src/lib/library/store.ts");
  const tea = { id: TEA, username: "tea", role: "user", autoApproveRequests: false, requestLimitMovies: null, requestLimitSeries: null } as never;
  const admin = { id: "u_admin", username: "admin", role: "admin" } as never;
  assert.equal(startMissingRequestJob(tea, [{ type: "movie", tmdbId: 101 }], admin), true);
  for (let i = 0; i < 200 && getMissingRequestJob(TEA)?.status === "running"; i++) await new Promise((r) => setTimeout(r, 25));
  const job = getMissingRequestJob(TEA)!;
  assert.equal(job.status, "done");
  assert.equal(job.added, 1, JSON.stringify(job));
  const req = loadRequests().find((r) => r.tmdbId === 101)!;
  assert.equal(req.userId, TEA, "the request is Téa's");
  assert.equal(req.status, "approved");
  assert.equal(req.decidedBy, "admin");
  assert.ok(getMovieByTmdbId(101), "the film is in the library, its search queued");
  assert.deepEqual((await missingImportedTitles(TEA)).map((x) => x.tmdbId), [201], "no longer offered");
});

test("Téa sending them herself: a pending request for an admin", async () => {
  const { startMissingRequestJob, getMissingRequestJob } = await import("../src/lib/netflix/missingTitles.ts");
  const { loadRequests } = await import("../src/lib/requests/store.ts");
  const tea = { id: TEA, username: "tea", role: "user", autoApproveRequests: false, requestLimitMovies: null, requestLimitSeries: null } as never;
  assert.equal(startMissingRequestJob(tea, [{ type: "series", tmdbId: 201 }]), true);
  for (let i = 0; i < 200 && getMissingRequestJob(TEA)?.status === "running"; i++) await new Promise((r) => setTimeout(r, 25));
  const job = getMissingRequestJob(TEA)!;
  assert.equal(job.pending, 1, JSON.stringify(job));
  assert.equal(loadRequests().find((r) => r.tmdbId === 201)?.status, "pending");
});
