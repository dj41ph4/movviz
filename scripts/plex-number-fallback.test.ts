import test from "node:test";
import assert from "node:assert/strict";
import { matchPlexEpisodesToLibrary } from "../src/lib/plex/librarySync.ts";
import type { LibrarySeason } from "../src/lib/library/types.ts";

const season = (episodes: Array<[number, string | null]>) => [{ seasonNumber: 1, monitored: true, episodes: episodes.map(([n, path]) => ({
  seasonNumber: 1, episodeNumber: n, monitored: true, status: path ? "available" : "missing", airDate: null, title: `E${n}`,
  file: path ? { path, quality: null, resolution: null, videoCodec: null, audioCodec: null, hdr: null, source: null, size: 1, addedAt: 1 } : null,
  activeInfoHash: null, plexRatingKey: null,
})) }] as unknown as LibrarySeason[];
const pe = (n: number, path: string) => ({ seasonNumber: 1, episodeNumber: n, file: { path }, ratingKey: `k${n}` });

// Opus audit, 2026-11-30: Plex once filed the FAN-CUT folder under the official GT.
test("a Plex item filed in another series' folder is never taken on its number alone", () => {
  const gt = season([[1, "/data/série/Dragon Ball GT/Saison 1/Dragon Ball GT - S01E01.mkv"], [2, null]]);
  const out = matchPlexEpisodesToLibrary(gt, [pe(2, "/volume1/plex/série/Dragon Ball GT FAN-CUT/Saison 1/Dragon Ball GT FAN-CUT - S01E02.mkv")], []);
  assert.equal(out.has("1-2"), false);
});

test("an episode with its own file never takes a Plex item of another series folder", () => {
  const s = season([[1, "/data/série/X/Saison 1/X - S01E01.mkv"]]);
  const out = matchPlexEpisodesToLibrary(s, [pe(1, "/volume1/plex/série/Y/Saison 1/Y - S01E01.mkv")], []);
  assert.equal(out.has("1-1"), false);
});

test("a missing episode still takes the Plex item of its own series folder", () => {
  const s = season([[1, "/data/série/X/Saison 1/X - S01E01.mkv"], [2, null]]);
  const out = matchPlexEpisodesToLibrary(s, [pe(2, "/volume1/plex/série/X/Saison 1/X - S01E02.mkv")], []);
  assert.equal(out.get("1-2")?.ratingKey, "k2");
});
