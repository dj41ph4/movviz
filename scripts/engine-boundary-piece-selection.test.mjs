import test from "node:test";
import assert from "node:assert/strict";
import { Selections } from "../engine/node_modules/webtorrent/lib/selections.js";
import { WebTorrentBackend } from "../engine/src/backends/WebTorrentBackend.mjs";

// Pièces 0-9 : le fichier voulu (pièces 0-4) partage la pièce 4 avec l'épisode suivant,
// non voulu (pièces 4-9) — cas des 9 épisodes de l'intégrale Dragon Ball Z Kai bloqués à 99 %.
function fakeTorrent() {
  const selections = new Selections();
  const file = (from, to) => ({
    _startPiece: from, _endPiece: to,
    select() { selections.insert({ from, to, offset: 0, priority: 0 }); },
    deselect() { selections.remove({ from, to, isStreamSelection: false }); },
  });
  return { selections, files: [file(0, 4), file(4, 9)], critical() {} };
}
const selected = (sel, piece) => { for (let i = 0; i < sel.length; i++) { const s = sel.get(i); if (piece >= s.from && piece <= s.to) return true; } return false; };

test("la pièce partagée avec un fichier écarté reste demandée", () => {
  const t = fakeTorrent();
  const backend = Object.create(WebTorrentBackend.prototype);
  backend._watchSelectiveCompletion = () => {};
  backend._clientSelectFiles({ _wtTorrent: t, infoHash: "x" }, new Set([0]));
  for (let p = 0; p <= 4; p++) assert.ok(selected(t.selections, p), `pièce ${p}`);
  assert.ok(!selected(t.selections, 7), "le fichier écarté n'est pas téléchargé");
});

test("témoin : l'ancien ordre (sélection puis désélection) perdait la pièce partagée", () => {
  const t = fakeTorrent();
  t.files[0].select();
  t.files[1].deselect();
  assert.ok(!selected(t.selections, 4));
});
