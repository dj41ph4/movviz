import { test } from "node:test";
import assert from "node:assert/strict";
import { capsAreStale, CAPS_MAX_AGE_MS } from "../src/lib/indexers/capsFreshness.ts";

test("caps jamais testées : rechargées à la première recherche", () => {
  assert.equal(capsAreStale({ lastTest: undefined }), true);
});

test("caps de moins d'une heure : la recherche ne les recharge pas", () => {
  const now = 1_000_000_000;
  assert.equal(capsAreStale({ lastTest: { ok: true, at: now - 59 * 60 * 1000 } }, now), false);
});

test("caps d'une heure ou plus : rechargées avant la recherche", () => {
  const now = 1_000_000_000;
  assert.equal(capsAreStale({ lastTest: { ok: true, at: now - CAPS_MAX_AGE_MS } }, now), true);
  assert.equal(capsAreStale({ lastTest: { ok: false, at: now - 6 * CAPS_MAX_AGE_MS } }, now), true);
});
