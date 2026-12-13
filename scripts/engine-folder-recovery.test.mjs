import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Never touch an installed user's download state.
const root = await mkdtemp(path.join(tmpdir(), "movviz-folder-recovery-"));
process.env.MOVVIZ_CONFIG_DIR = root;
process.env.MOVVIZ_DATA_DIR = root;
const { MovvizEngine } = await import("../engine/src/engine.mjs");

function engineWithMissingFolder() {
  const engine = new MovvizEngine();
  engine.state = { torrents: [{ infoHash: "abc", magnetURI: "magnet:?xt=urn:btih:abc", instanceId: "films", addedAt: 1 }] };
  const live = [];
  const inst = {
    cfg: { id: "films" },
    folderError: "EACCES: permission denied, mkdir '/Volumes/Films'",
    add: async (_id, opts) => { if (inst.folderError) throw new Error("download folder unavailable"); live.push(opts); },
    restoreImported: () => {},
    persistable: () => live,
  };
  engine.instances.set("films", inst);
  return { engine, inst, live };
}

test("disque externe pas encore monté : le torrent reste dans la file sauvegardée", async () => {
  const { engine, live } = engineWithMissingFolder();
  await engine.resumeTorrents();
  assert.equal(live.length, 0);
  engine.persist();
  assert.deepEqual(engine.state.torrents.map((t) => t.infoHash), ["abc"]);
});

test("le dossier revient : le torrent reprend une seule fois, sans doublon dans la file", async () => {
  const { engine, inst, live } = engineWithMissingFolder();
  await engine.resumeTorrents();
  inst.folderError = null;
  await engine.resumeDeferred("films");
  assert.equal(live.length, 1);
  assert.equal(live[0].infoHash, "abc");
  engine.persist();
  assert.equal(engine.state.torrents.length, 1);
});
