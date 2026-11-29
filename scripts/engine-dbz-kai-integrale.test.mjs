import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AbstractBackend } from "../engine/src/backends/AbstractBackend.mjs";
import { fileEpisodeTitleSource } from "../engine/src/episodeTitleMatch.mjs";

// Vrai pack C411 « Dragon.Ball.Z.Kai.INTEGRALE.2009.VFF.1080p.BluRay.HDLight.AC3.2.0.x264-NOTAG »
// (167 fichiers, numérotation japonaise) contre la fiche TMDb 61709 (version internationale,
// 6 saisons, 158 épisodes + une entrée S1E98 sans titre). Avant le correctif : 24 fichiers bien
// placés, 29 mal placés (« Le Combat Contre C-18 » → S1E18), 114 ignorés.
const names = readFileSync(new URL("./fixtures/dbz-kai-c411-integrale.names.txt", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean);
const eps = JSON.parse(readFileSync(new URL("./fixtures/dbz-kai-tmdb-61709.episodes.json", import.meta.url), "utf8"));
const targets = eps.map(([season, episode, title]) => (title ? { season, episode, title } : { season, episode }));
const files = names.map((name) => ({ name, path: `Dragon Ball Z Kaï/${name}`, length: 5e8 }));
const backend = Object.create(AbstractBackend.prototype);
backend.cfg = { id: "test", logTag: "test" };
const titleMap = backend._titleAssignment(files, targets);
const placement = new Map(files.map((f) => {
  const m = targets.filter((t) => backend._matchesEpisode(f, t, targets, titleMap));
  return [Number(f.name.match(/Kaï (\d{3})/)[1]), m.map((t) => `S${t.season}E${t.episode}`)];
}));

test("le titre entre guillemets est celui qui est comparé", () => {
  assert.equal(fileEpisodeTitleSource(names.find((n) => n.includes(" 159 "))), "Tiens Bon Kakarot ! Tu Es Le Plus Grand Des Guerriers");
  assert.equal(fileEpisodeTitleSource(names.find((n) => n.includes(" 005 "))), "Survivre Dans La Nature ! La Lune Réveille Gohan");
  assert.equal(fileEpisodeTitleSource("002 Le Chat et La Souris (2e partie).mkv"), "002 Le Chat et La Souris (2e partie)");
});

test("chaque fichier va au plus à un épisode, et jamais deux fichiers au même", () => {
  const used = new Set();
  for (const [n, m] of placement) {
    assert.ok(m.length <= 1, `fichier ${n} → ${m.join(",")}`);
    if (m[0]) { assert.ok(!used.has(m[0]), `${m[0]} pris deux fois`); used.add(m[0]); }
  }
});

test("les 158 épisodes TMDb sont remplis, dans l'ordre du pack", () => {
  const placed = [...placement].filter(([, m]) => m.length).sort((a, b) => a[0] - b[0]);
  assert.equal(placed.length, 158);
  const keys = placed.map(([, [k]]) => k.match(/S(\d+)E(\d+)/).slice(1).map(Number)).map(([s, e]) => s * 1000 + e);
  assert.deepEqual(keys, [...keys].sort((a, b) => a - b));
});

test("repères : fin de saisons, traductions différentes, fin de série", () => {
  const at = (n) => placement.get(n)[0];
  assert.equal(at(26), "S1E26");
  assert.equal(at(27), "S2E1");
  assert.equal(at(53), "S3E1");
  assert.equal(at(78), "S4E1");
  assert.equal(at(97), "S4E20");
  assert.equal(at(99), "S5E1");
  assert.equal(at(118), "S5E13"); // « Le Combat Contre C-18 » n'est pas S1E18
  assert.equal(at(122), "S5E17"); // autre traduction du même épisode
  assert.equal(at(141), "S6E1");
  assert.equal(at(164), "S6E24"); // « Goku, Notre Héros » ≈ « Goku est le plus fort d'entre nous »
  assert.equal(at(166), "S6E25");
  assert.equal(at(167), "S6E26");
});

test("les épisodes propres à la version japonaise ne prennent la place de personne", () => {
  for (const n of [98, 101, 102, 103, 106, 108, 111, 113, 165]) assert.equal(placement.get(n)[0], undefined, `fichier ${n}`);
});
