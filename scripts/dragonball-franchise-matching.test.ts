import test from "node:test";
import assert from "node:assert/strict";
import { releaseTitleMatches } from "../src/lib/library/matching.ts";

// 2026-09-08: « Dragon Ball Super S02 » was grabbed for Dragon Ball S2 — its 13
// files sat in « Dragon Ball/Saison 2 » until 2026-11-30. The library-index
// check only protects a sibling that is in the library; the franchise table
// protects it either way.
const cases: Array<[string, string, boolean]> = [
  ["Dragon Ball Super", "Dragon Ball", false],
  ["Dragon Ball Z", "Dragon Ball", false],
  ["Dragon Ball GT", "Dragon Ball", false],
  ["Dragon Ball Daima", "Dragon Ball", false],
  ["Dragon Ball Z", "Dragon Ball Z Kaï", false],
  ["Dragon Ball Z Kai", "Dragon Ball Z", false],
  ["Dragon Ball GT", "Dragon Ball GT FAN-CUT", false],
  ["Dragon Ball Super", "Dragon Ball Super : Beerus", false],
  ["Dragon Ball", "Dragon Ball", true],
  ["Dragon Ball Z", "Dragon Ball Z", true],
  ["Dragon Ball GT", "Dragon Ball GT", true],
  ["Dragon Ball Super", "Dragon Ball Super", true],
  ["Dragon Ball Kai", "Dragon Ball Z Kaï", true],
  ["Dragon Ball Z Kai", "Dragon Ball Z Kaï", true],
  ["Dragon Ball Super Beerus", "Dragon Ball Super : Beerus", true],
  ["Dragon Ball Heroes", "Super Dragon Ball Heroes", true],
  ["Dragon Ball DAIMA", "Dragon Ball DAIMA", true],
];

for (const [release, target, expected] of cases) {
  test(`« ${release} » ${expected ? "is" : "is never"} a release of « ${target} », library or not`, () => {
    assert.equal(releaseTitleMatches(release, target), expected);
  });
}

// Opus audit, 2026-11-30: a franchise name followed by more words went through.
const prefixed: Array<[string, string, boolean]> = [
  ["Dragon Ball Z Remastered", "Dragon Ball", false],
  ["Dragon Ball Z Kai The Final Chapters", "Dragon Ball Z", false],
  ["Super Dragon Ball Heroes Ultra God Mission", "Dragon Ball", false],
  ["Dragon Ball Super Beerus", "Dragon Ball Super", false],
  ["Dragon Ball Z Remastered", "Dragon Ball Z", true],
  ["Super Dragon Ball Heroes Ultra God Mission", "Super Dragon Ball Heroes", true],
  ["Dragon Ball Remastered", "Dragon Ball", true],
];
for (const [release, target, expected] of prefixed) {
  test(`« ${release} » ${expected ? "is" : "is never"} a release of « ${target} » (extra words)`, () => {
    assert.equal(releaseTitleMatches(release, target), expected);
  });
}
