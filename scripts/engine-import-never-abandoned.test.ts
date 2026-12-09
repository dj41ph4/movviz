import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Les Sisters S04 (2026-12-09) : la récupération des téléchargements avait
 * déplacé les fichiers dans la bibliothèque quelques secondes avant l'import du
 * moteur. Le moteur ne trouvait plus sa source, abandonnait après 5 échecs et la
 * carte restait « bloquée à 100 % » pour toujours. Un téléchargement terminé doit
 * finir importé quoi qu'il arrive.
 */
const HASH = "0ff5d77962e53d8658213be6f455dc214de2db54";

async function backendWith(downloadPath: string, files: { name: string; path: string; length: number }[], meta: Record<string, unknown>) {
  const { AbstractBackend } = await import("../engine/src/backends/AbstractBackend.mjs");
  const backend: any = Object.create(AbstractBackend.prototype);
  backend.cfg = { id: "series", logTag: "test", category: "series", downloadPath, completedPath: downloadPath, maxActive: 0 };
  backend.meta = new Map([[HASH, { libraryRef: "episode:sr_x:4:6", title: "Les Sisters", addedAt: 1, ...meta }]]);
  backend.importedHistory = new Map();
  backend.onChange = () => {};
  backend.emitActivity = () => {};
  const removed: string[] = [];
  let present = true;
  backend._clientSnapshot = () => ({ infoHash: HASH, name: "Les.Sisters.S04E06", length: files.reduce((n, f) => n + f.length, 0), files });
  backend._clientRemove = async (h: string) => { removed.push(h); present = false; return true; };
  backend._clientList = () => (present ? [{ infoHash: HASH, files, done: false }] : []);
  backend._clientGet = () => null;
  backend.manualSeed = { report: () => null };
  return { backend, removed };
}

function mockLibrary(files: unknown[]) {
  const calls: string[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: unknown) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ files }), { status: 200 });
  }) as typeof fetch;
  return { calls, restore: () => { globalThis.fetch = real; } };
}

test("le délai entre deux essais d'import grandit sans jamais abandonner", async () => {
  const { importRetryDelayMs } = await import("../engine/src/backends/AbstractBackend.mjs");
  assert.equal(importRetryDelayMs(1), 30_000);
  assert.equal(importRetryDelayMs(2), 120_000);
  assert.ok(importRetryDelayMs(5) > importRetryDelayMs(4));
  assert.equal(importRetryDelayMs(50), 2 * 60 * 60_000, "plafonné à 2 h, mais toujours un nouvel essai");
});

test("source déplacée dans la bibliothèque : le torrent est adopté comme importé", async () => {
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-adopt-"));
  const files = [{ name: "Les.Sisters.S04E06.mkv", path: "Les.Sisters.S04E06/Les.Sisters.S04E06.mkv", length: 275543622 }];
  const { backend, removed } = await backendWith(dl, files, { importError: "ENOENT: no such file", importFailCount: 1, importRetryAt: Date.now() + 30_000 });
  const lib = mockLibrary([{ path: "/data/série/Les Sisters/Saison 4/Les Sisters - S04E06.mkv", size: 275543622, season: 4, episode: 6 }]);
  try {
    assert.equal(backend.summary({ infoHash: HASH, length: 275543622, downloaded: 275543622, files }).state, "blocked");
    assert.equal(backend.summary({ infoHash: HASH, length: 275543622, downloaded: 275543622, files }).importPending.message, "ENOENT: no such file", "la carte montre la vraie raison, pas « aucune source »");
    assert.equal(await backend._adoptLibraryImport(HASH), true);
  } finally { lib.restore(); }
  assert.match(lib.calls[0], /\/api\/library\/imported-files$/);
  assert.deepEqual(removed, [HASH], "le torrent quitte le client, sans rien supprimer");
  assert.equal(backend.meta.has(HASH), false);
  const hist = backend.importedHistory.get(HASH);
  assert.equal(hist.notifiedLibrary, true);
  assert.equal(hist.movedTo, "/data/série/Les Sisters/Saison 4/Les Sisters - S04E06.mkv");
  assert.equal(backend.importedSummary(hist).state, "completed", "la carte passe en Terminés");
  fs.rmSync(dl, { recursive: true, force: true });
});

test("source intacte : pas d'adoption, c'est l'import normal qui s'en charge", async () => {
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-adopt-"));
  const rel = "Show/Show.S01E01.mkv";
  fs.mkdirSync(path.join(dl, "Show"), { recursive: true });
  fs.writeFileSync(path.join(dl, rel), "abcd");
  const { backend, removed } = await backendWith(dl, [{ name: "Show.S01E01.mkv", path: rel, length: 4 }], { stalled: true });
  const lib = mockLibrary([{ path: "/lib/Show - S01E01.mkv", size: 4, season: 1, episode: 1 }]);
  try {
    assert.equal(await backend._adoptLibraryImport(HASH), false);
  } finally { lib.restore(); }
  assert.equal(lib.calls.length, 0, "la bibliothèque n'est même pas interrogée");
  assert.deepEqual(removed, []);
  assert.equal(backend.meta.has(HASH), true);
  fs.rmSync(dl, { recursive: true, force: true });
});

test("bibliothèque sans fichier de ce torrent : rien n'est adopté, nouvel essai plus tard", async () => {
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-adopt-"));
  const { backend, removed } = await backendWith(dl, [{ name: "Dead.S01E01.mkv", path: "Dead/Dead.S01E01.mkv", length: 10 }], { stalled: true });
  const lib = mockLibrary([]);
  try {
    assert.equal(await backend._adoptLibraryImport(HASH), false);
    assert.equal(await backend._adoptLibraryImport(HASH), false);
  } finally { lib.restore(); }
  assert.equal(lib.calls.length, 1, "une seule demande par fenêtre de 10 min");
  assert.deepEqual(removed, []);
  fs.rmSync(dl, { recursive: true, force: true });
});

test("un import en échec n'est plus jamais marqué abandonné et se réessaie", async () => {
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-adopt-"));
  const files = [{ name: "X.S01E01.mkv", path: "X/X.S01E01.mkv", length: 10 }];
  const { backend } = await backendWith(dl, files, {});
  backend.cfg.autoMoveOnComplete = true;
  backend.cfg.seedRatio = 1;
  backend.reconcileQueue = () => {};
  backend._import = async () => { throw new Error("ENOENT: source absente"); };
  const real = globalThis.fetch;
  globalThis.fetch = (async () => new Response("{}")) as typeof fetch;
  try {
    for (let i = 0; i < 8; i++) {
      const m = backend.meta.get(HASH);
      m.importRetryAt = null;
      await backend.onComplete(HASH);
    }
  } finally { globalThis.fetch = real; }
  const m = backend.meta.get(HASH);
  assert.equal(m.importFailCount, 8);
  assert.equal(m.importAbandoned, undefined);
  assert.ok(m.importRetryAt > Date.now(), "un nouvel essai est toujours programmé");
  fs.rmSync(dl, { recursive: true, force: true });
});
