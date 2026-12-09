import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const config = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-recover-grace-"));
process.env.MOVVIZ_CONFIG_DIR = config;
process.env.MOVVIZ_DATA_DIR = config;
const { engineImportSettled, ENGINE_SETTLE_MS } = await import("../src/lib/library/recoverDownloads.ts");

// Les Sisters S04 (2026-12-09) : la récupération a déplacé les fichiers 33 s
// avant l'import du moteur, qui a ensuite échoué faute de source.
test("la récupération laisse au moteur le temps de faire son propre import", () => {
  const now = 1_000_000_000;
  assert.equal(engineImportSettled({ completedAt: null }, now), false, "octets complets mais import moteur pas commencé");
  assert.equal(engineImportSettled({}, now), false);
  assert.equal(engineImportSettled({ completedAt: now - 33_000 }, now), false, "le cas de prod : 33 s après la fin");
  assert.equal(engineImportSettled({ completedAt: now - ENGINE_SETTLE_MS + 1 }, now), false);
  assert.equal(engineImportSettled({ completedAt: now - ENGINE_SETTLE_MS }, now), true, "resté en plan : la récupération peut prendre le relais");
});
