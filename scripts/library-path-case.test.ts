import { test } from "node:test";
import assert from "node:assert/strict";
import { pathsCaseInsensitive } from "../src/lib/library/pathCase.ts";

test("macOS et Windows comparent les chemins sans tenir compte de la casse", () => {
  assert.equal(pathsCaseInsensitive("darwin"), true);
  assert.equal(pathsCaseInsensitive("win32"), true);
});

test("Linux (NAS, Docker) garde la comparaison exacte", () => {
  assert.equal(pathsCaseInsensitive("linux"), false);
});

import { pathKey } from "../src/lib/library/pathCase.ts";

test("macOS : un nom accentué décomposé (NFD) et composé (NFC) ont la même clé", () => {
  const nfc = "/Volumes/Films/Amélie (2001)/Amélie.mkv";
  const nfd = nfc.normalize("NFD");
  assert.notEqual(nfc, nfd);
  assert.equal(pathKey(nfd, "darwin"), pathKey(nfc, "darwin"));
});

test("Linux : les deux formes restent des fichiers distincts", () => {
  const nfc = "/data/Amélie.mkv";
  assert.notEqual(pathKey(nfc.normalize("NFD"), "linux"), pathKey(nfc, "linux"));
});
