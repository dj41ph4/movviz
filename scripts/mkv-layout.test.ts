import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matroskaTracksAfterFirstCluster, mkvNeedsRemuxForLinearDemuxer } from "@/lib/playback/mkvLayout";

// Élément EBML : id (octets bruts) + taille sur 8 octets + données.
function el(id: number[], data: number[] = []): number[] {
  const size = [0x01, 0, 0, 0, 0, 0, 0, 0];
  let n = data.length;
  for (let i = 7; i >= 1; i--) { size[i] = n & 0xff; n = Math.floor(n / 256); }
  return [...id, ...size, ...data];
}
const EBML = el([0x1a, 0x45, 0xdf, 0xa3], el([0x42, 0x82], [0x6d, 0x61, 0x74, 0x72, 0x6f, 0x73, 0x6b, 0x61]));
const SEEKHEAD = el([0x11, 0x4d, 0x9b, 0x74], [0, 0, 0, 0]);
const INFO = el([0x15, 0x49, 0xa9, 0x66], el([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40]));
const VOID = el([0xec], new Array(40).fill(0));
const TRACKS = el([0x16, 0x54, 0xae, 0x6b], el([0xae], el([0x86], [0x56, 0x5f, 0x4d])));
const CLUSTER = el([0x1f, 0x43, 0xb6, 0x75], el([0xe7], [0]));
const segment = (children: number[]) => [0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, ...children];

test("MKV aux pistes écrites après les données (Le Meilleur Pâtissier S15E01, Lavf58) : remux nécessaire", () => {
  const head = Uint8Array.from([...EBML, ...segment([...SEEKHEAD, ...VOID, ...INFO, ...VOID, ...CLUSTER, ...CLUSTER])]);
  assert.equal(matroskaTracksAfterFirstCluster(head), true);
});

test("MKV classique (pistes avant les données) : lecture directe inchangée", () => {
  const head = Uint8Array.from([...EBML, ...segment([...SEEKHEAD, ...INFO, ...TRACKS, ...CLUSTER])]);
  assert.equal(matroskaTracksAfterFirstCluster(head), false);
});

test("pas un MKV, ou début tronqué : aucun verdict, lecture directe inchangée", () => {
  assert.equal(matroskaTracksAfterFirstCluster(Uint8Array.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70])), false);
  assert.equal(matroskaTracksAfterFirstCluster(Uint8Array.from([...EBML, ...segment([...SEEKHEAD, ...INFO])])), false);
  assert.equal(matroskaTracksAfterFirstCluster(new Uint8Array(0)), false);
});

test("fichier réel sur disque : lit l'en-tête, ignore les autres extensions et les chemins absents", async () => {
  const dir = mkdtempSync(join(tmpdir(), "movviz-mkv-"));
  try {
    const late = join(dir, "late.mkv");
    writeFileSync(late, Uint8Array.from([...EBML, ...segment([...SEEKHEAD, ...INFO, ...CLUSTER])]));
    const normal = join(dir, "normal.mkv");
    writeFileSync(normal, Uint8Array.from([...EBML, ...segment([...SEEKHEAD, ...INFO, ...TRACKS, ...CLUSTER])]));
    const mp4 = join(dir, "late.mp4");
    writeFileSync(mp4, Uint8Array.from([...EBML, ...segment([...CLUSTER])]));
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(late), true);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(late), true);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(normal), false);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(mp4), false);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(join(dir, "absent.mkv")), false);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(null), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
