import { test } from "node:test";
import assert from "node:assert/strict";
import { lighterPlexMedia, pickPlexMedia, type PlexMediaLike } from "@/lib/player/plexMedia";

const DURATION = 7_200_000;
const media = (id: number, width: number, height: number, codec: string, extra: Partial<PlexMediaLike> & { bitDepth?: number } = {}): PlexMediaLike => ({
  id, width, height, duration: DURATION, videoCodec: codec,
  Part: [{ id: id * 10, Stream: [{ streamType: 1, codec, bitDepth: extra.bitDepth ?? 8 }] }],
  ...extra,
});
const uhd = media(1, 3840, 2160, "hevc", { bitDepth: 10 });

test("sans identifiant la première version est lue, un identifiant inconnu n'en choisit aucune", () => {
  const list = [uhd, media(2, 1920, 1080, "h264")];
  assert.equal(pickPlexMedia(list, null)?.id, 1);
  assert.equal(pickPlexMedia(list, "2")?.id, 2);
  assert.equal(pickPlexMedia(list, "99"), null);
  assert.equal(pickPlexMedia([], null), null);
});

test("un film 4K propose sa meilleure version 1080p", () => {
  assert.equal(lighterPlexMedia([uhd, media(2, 1280, 720, "h264"), media(3, 1920, 800, "hevc", { bitDepth: 10 })])?.id, 3);
});

test("aucun relais sans vraie version plus légère", () => {
  assert.equal(lighterPlexMedia([uhd]), null);
  assert.equal(lighterPlexMedia([media(1, 1920, 1080, "hevc"), media(2, 1280, 720, "h264")]), null);
  assert.equal(lighterPlexMedia([uhd, media(2, 3840, 1600, "hevc")]), null);
  assert.equal(lighterPlexMedia([uhd, media(2, 1920, 1080, "av1")]), null);
  assert.equal(lighterPlexMedia([uhd, media(2, 1920, 1080, "h264", { bitDepth: 10 })]), null);
});

test("un autre montage, une durée inconnue ou un fichier en plusieurs parties est écarté", () => {
  assert.equal(lighterPlexMedia([uhd, media(2, 1920, 1080, "h264", { duration: DURATION + 60_000 })]), null);
  assert.equal(lighterPlexMedia([uhd, media(2, 1920, 1080, "h264", { duration: undefined })]), null);
  assert.equal(lighterPlexMedia([uhd, media(2, 1920, 1080, "h264", { Part: [{ id: 1 }, { id: 2 }] })]), null);
});
