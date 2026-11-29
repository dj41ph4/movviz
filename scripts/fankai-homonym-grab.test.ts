import { test } from "node:test";
import assert from "node:assert/strict";
import { isOfficialHomonym } from "@/lib/library/fankaiGrab";

const fanDbzKai = { title: "Dragon Ball Z Kaï", aliases: ["Dragon Ball Z Kai"] };

test("intégrale choisie depuis la fiche officielle Dragon Ball Z Kai (2009) : reste sur cette fiche", () => {
  assert.equal(isOfficialHomonym({ tmdbId: 61709, title: "Dragon Ball Z Kaï", originalTitle: "ドラゴンボール改", aliases: [] }, fanDbzKai), true);
  assert.equal(isOfficialHomonym({ tmdbId: 61709, title: "Dragon Ball Kai", originalTitle: "Dragon Ball Z Kai", aliases: [] }, fanDbzKai), true);
});

test("une version fan choisie depuis la série dont elle est tirée garde son rattachement Fan-Kai", () => {
  assert.equal(isOfficialHomonym({ tmdbId: 12971, title: "Dragon Ball Z", originalTitle: "ドラゴンボールZ", aliases: [] }, fanDbzKai), false);
  assert.equal(isOfficialHomonym({ tmdbId: 13916, title: "Death Note", originalTitle: null, aliases: [] }, { title: "Death Note Kaï (Roro)", aliases: [] }), false);
});

test("sans fiche courante, ou depuis une fiche Fan-Kai : comportement inchangé", () => {
  assert.equal(isOfficialHomonym(null, fanDbzKai), false);
  assert.equal(isOfficialHomonym({ tmdbId: 1942422550, title: "Dragon Ball Z Kaï", originalTitle: null, aliases: [] }, fanDbzKai), false);
});
