import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// A TVDB-numbered show the resync left with no proven TMDb link at all
// (Jujutsu Kaisen, Blue Lock, Dr. STONE… in production): its episodes must
// still get their TMDb still and synopsis, found by air date — and only
// when that date designates one single episode on each side.
const config = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-stills-cfg-"));
process.env.MOVVIZ_CONFIG_DIR = config;
process.env.MOVVIZ_DATA_DIR = config;
process.env.MOVVIZ_TMDB_API_KEY = "test-key";

const TMDB_ID = 990777;
const day = (n: number) => new Date(Date.UTC(2020, 9, 3) + n * 86_400_000).toISOString().slice(0, 10);
const tmdbEp = (s: number, e: number, d: number) => ({ season_number: s, episode_number: e, name: `TMDb ${s}x${e}`, air_date: day(d), overview: `Résumé ${s}x${e}`, still_path: `/still-${s}-${e}.jpg` });
// TMDb: one long season (weekly), a double episode the same day, and a
// season 2 much later; specials apart.
const tmdbS1 = [tmdbEp(1, 1, 0), tmdbEp(1, 2, 7), tmdbEp(1, 3, 14), tmdbEp(1, 4, 21), tmdbEp(1, 5, 28), tmdbEp(1, 6, 28), tmdbEp(1, 7, 35)];
const tmdbS2 = [tmdbEp(2, 1, 400), tmdbEp(2, 2, 407)];
const tmdbS0 = [tmdbEp(0, 1, 7)];
const asked: string[] = [];

const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  asked.push(url.pathname);
  if (url.pathname === `/3/tv/${TMDB_ID}`) return json({ id: TMDB_ID, name: "Arc Show", first_air_date: day(0), genres: [{ id: 16, name: "Animation" }], origin_country: ["JP"], external_ids: {}, seasons: [
    { season_number: 0, name: "Specials", episode_count: 1, air_date: day(7) },
    { season_number: 1, name: "Saison 1", episode_count: 7, air_date: day(0), poster_path: "/s1.jpg" },
    { season_number: 2, name: "Saison 2", episode_count: 2, air_date: day(400), poster_path: "/s2.jpg" },
  ] });
  if (url.pathname === `/3/tv/${TMDB_ID}/season/0`) return json({ name: "Specials", air_date: day(7), episodes: tmdbS0 });
  if (url.pathname === `/3/tv/${TMDB_ID}/season/1`) return json({ name: "Saison 1", air_date: day(0), poster_path: "/s1.jpg", episodes: tmdbS1 });
  if (url.pathname === `/3/tv/${TMDB_ID}/season/2`) return json({ name: "Saison 2", air_date: day(400), poster_path: "/s2.jpg", episodes: tmdbS2 });
  return json({}, 404);
}) as typeof fetch;
test.after(() => { globalThis.fetch = realFetch; });

const { addSeries, getSeriesByTmdbId } = await import("../src/lib/library/store.ts");
const { projectSeason } = await import("../src/lib/library/tvdbProjection.ts");

const ep = (s: number, e: number, d: number | null, coord: { seasonNumber: number; episodeNumber: number } | null = null) => ({
  seasonNumber: s, episodeNumber: e, title: `Mon titre ${s}x${e}`, airDate: d == null ? null : day(d), monitored: true,
  status: "missing" as const, file: null, activeInfoHash: null, plexRatingKey: null, tmdbCoordinate: coord,
});
addSeries({
  id: "sr_stills", tmdbId: TMDB_ID, imdbId: null, title: "Arc Show", year: 2020, releaseDate: day(0), overview: "", posterPath: null, backdropPath: null,
  rating: 0, genres: ["Animation"], isAnime: true, tvStatus: "Ended", monitored: true, qualityProfileId: "default", addedAt: 1, plexRatingKey: null,
  episodeOrder: "tvdb",
  seasons: [
    { seasonNumber: 0, name: "Specials", monitored: true, episodes: [ep(0, 1, 7)] },
    // TVDB arc 1: TMDb 1x1–1x3, the last one listed a day late (time zone).
    { seasonNumber: 1, name: "Arc 1", monitored: true, episodes: [ep(1, 1, 0), ep(1, 2, 7), ep(1, 3, 15)] },
    // TVDB arc 2: 1x4 already proven elsewhere, a double episode (ambiguous),
    // one without a date, then TMDb season 2.
    { seasonNumber: 2, name: "Arc 2", monitored: true, episodes: [ep(2, 1, 21), ep(2, 2, 28), ep(2, 3, 28), ep(2, 4, null), ep(2, 5, 400)] },
    { seasonNumber: 3, name: "Arc 3", monitored: true, episodes: [ep(3, 1, 999, { seasonNumber: 1, episodeNumber: 4 })] },
  ],
} as never);
const series = () => getSeriesByTmdbId(TMDB_ID)!;

test("episodes without a TMDb link get their still by air date, one day off allowed", async () => {
  const s1 = await projectSeason(series(), 1);
  assert.deepEqual(s1!.episodes.map((e) => e.stillPath), ["/still-1-1.jpg", "/still-1-2.jpg", "/still-1-3.jpg"]);
  assert.equal(s1!.episodes[0].overview, "Résumé 1x1");
  assert.equal(s1!.episodes[0].title, "Mon titre 1x1", "the library's title stays");
  assert.equal(s1!.posterPath, "/s1.jpg");
  assert.ok(!asked.includes(`/3/tv/${TMDB_ID}/season/2`), "a TMDb season starting after every date is never asked");
});

test("never a guess: a TMDb episode linked elsewhere, a shared date or no date gives no still", async () => {
  const s2 = await projectSeason(series(), 2);
  assert.deepEqual(s2!.episodes.map((e) => e.stillPath), [null, null, null, null, "/still-2-1.jpg"]);
});

test("specials only match specials, proven links are kept as they are", async () => {
  const s0 = await projectSeason(series(), 0);
  assert.equal(s0!.episodes[0].stillPath, "/still-0-1.jpg");
  const s3 = await projectSeason(series(), 3);
  assert.equal(s3!.episodes[0].stillPath, "/still-1-4.jpg");
});
