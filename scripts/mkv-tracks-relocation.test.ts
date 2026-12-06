import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  applyBytePatches,
  matroskaServePatches,
  matroskaTracksAfterFirstCluster,
  mkvNeedsRemuxForLinearDemuxer,
  patchedFileStream,
  planMatroskaTracksRelocation,
} from "@/lib/playback/mkvLayout";

// Élément EBML : id (octets bruts) + taille sur 8 octets + données.
function el(id: number[], data: number[] = []): number[] {
  const size = [0x01, 0, 0, 0, 0, 0, 0, 0];
  let n = data.length;
  for (let i = 7; i >= 1; i--) { size[i] = n & 0xff; n = Math.floor(n / 256); }
  return [...id, ...size, ...data];
}
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
function crc32(data: number[]): number {
  let crc = 0xffffffff;
  for (const b of data) { crc ^= b; for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1; }
  return (crc ^ 0xffffffff) >>> 0;
}
const EBML = el([0x1a, 0x45, 0xdf, 0xa3], el([0x42, 0x82], [0x6d, 0x61, 0x74, 0x72, 0x6f, 0x73, 0x6b, 0x61]));
const INFO = el([0x15, 0x49, 0xa9, 0x66], el([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40]));
const TRACKS = el([0x16, 0x54, 0xae, 0x6b], el([0xae], el([0x86], [0x56, 0x5f, 0x4d, 0x50, 0x45, 0x47, 0x34])));
const CLUSTER = (fill: number) => el([0x1f, 0x43, 0xb6, 0x75], el([0xe7], [fill]));
const seek = (id: number[], pos: number) => el([0x4d, 0xbb], [...el([0x53, 0xab], id), ...el([0x53, 0xac], u32(pos))]);
const SEG_HEADER = 12; // id 4 + taille 8

/** MKV « Lavf58 / CANDIDE » : SeekHead avec CRC, Void réservé avant le 1er Cluster, Tracks en fin de fichier. */
function lateTracksFile(voidPayload: number, withCrc = true): Uint8Array {
  const voidEl = el([0xec], new Array(voidPayload).fill(0));
  const seekHeadSize = (entries: number[]) => el([0x11, 0x4d, 0x9b, 0x74], entries).length;
  const entriesFor = (tracksPos: number) => [...seek([0x15, 0x49, 0xa9, 0x66], 0), ...seek([0x16, 0x54, 0xae, 0x6b], tracksPos)];
  const shLen = seekHeadSize(entriesFor(0)) + (withCrc ? 6 : 0);
  const clusters = [...CLUSTER(1), ...CLUSTER(2), ...CLUSTER(3)];
  const infoRel = shLen;
  const tracksRel = shLen + INFO.length + voidEl.length + clusters.length;
  const entries = [...seek([0x15, 0x49, 0xa9, 0x66], infoRel), ...seek([0x16, 0x54, 0xae, 0x6b], tracksRel)];
  const seekHead = withCrc
    ? el([0x11, 0x4d, 0x9b, 0x74], [0xbf, 0x84, ...((c) => [c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff, c >>> 24])(crc32(entries)), ...entries])
    : el([0x11, 0x4d, 0x9b, 0x74], entries);
  const body = [...seekHead, ...INFO, ...voidEl, ...clusters, ...TRACKS];
  return Uint8Array.from([...EBML, ...el([0x18, 0x53, 0x80, 0x67], body)]);
}

async function plan(file: Uint8Array) {
  return planMatroskaTracksRelocation(file, file.length, async (o, l) => file.slice(o, o + l));
}
function patched(file: Uint8Array, patches: { offset: number; bytes: Uint8Array }[]) {
  const copy = file.slice();
  applyBytePatches(copy, 0, patches);
  return copy;
}

test("pistes en fin de fichier + Void réservé : servies avant le 1er Cluster, sans décaler un seul octet", async () => {
  const file = lateTracksFile(120);
  assert.equal(matroskaTracksAfterFirstCluster(file), true);
  const patches = await plan(file);
  assert.ok(patches);
  const out = patched(file, patches);
  assert.equal(out.length, file.length);
  assert.equal(matroskaTracksAfterFirstCluster(out), false);
  // Tracks recopié à la place du Void, suivi d'un Void qui comble le reste.
  const segData = EBML.length + SEG_HEADER;
  const voidAt = file.indexOf(0xec, segData + 40);
  assert.deepEqual([...out.subarray(voidAt, voidAt + TRACKS.length)], TRACKS);
  assert.equal(out[voidAt + TRACKS.length], 0xec);
  // Ancien Tracks : un Void de même taille. Les clusters sont intacts.
  assert.equal(out[file.length - TRACKS.length], 0xec);
  const firstCluster = file.indexOf(0x1f);
  assert.deepEqual([...out.subarray(firstCluster, file.length - TRACKS.length)], [...file.subarray(firstCluster, file.length - TRACKS.length)]);
});

test("SeekHead : l'entrée Tracks pointe la nouvelle place et le CRC-32 reste valide", async () => {
  const file = lateTracksFile(120);
  const out = patched(file, (await plan(file))!);
  const segData = EBML.length + SEG_HEADER;
  const shData = segData + 12;
  const shEnd = shData + (out[segData + 4 + 7] | (out[segData + 4 + 6] << 8));
  const stored = out[shData + 2] | (out[shData + 3] << 8) | (out[shData + 4] << 16) | (out[shData + 5] << 24);
  assert.equal(stored >>> 0, crc32([...out.subarray(shData + 6, shEnd)]));
  const posField = shEnd - 4;
  const rel = (out[posField] << 24 | out[posField + 1] << 16 | out[posField + 2] << 8 | out[posField + 3]) >>> 0;
  assert.equal(out[segData + rel], 0x16);
  assert.deepEqual([...out.subarray(segData + rel, segData + rel + TRACKS.length)], TRACKS);
});

test("Void tout juste de la taille des pistes, ou SeekHead sans CRC : relocation quand même", async () => {
  const exact = lateTracksFile(TRACKS.length - 9);
  assert.equal(matroskaTracksAfterFirstCluster(patched(exact, (await plan(exact))!)), false);
  const noCrc = lateTracksFile(120, false);
  assert.equal(matroskaTracksAfterFirstCluster(patched(noCrc, (await plan(noCrc))!)), false);
});

test("Void trop petit, ou MKV ordinaire : aucune relocation (remux comme avant / lecture directe)", async () => {
  assert.equal(await plan(lateTracksFile(10)), null);
  const normal = Uint8Array.from([...EBML, ...el([0x18, 0x53, 0x80, 0x67], [...INFO, ...TRACKS, ...CLUSTER(1)])]);
  assert.equal(await plan(normal), null);
});

test("fichier réel : plus de remux quand la relocation est possible, flux patché exact sur toute plage", async () => {
  const dir = mkdtempSync(join(tmpdir(), "movviz-mkv-reloc-"));
  try {
    const fixable = join(dir, "candide.mkv");
    const file = lateTracksFile(120);
    writeFileSync(fixable, file);
    const tooSmall = join(dir, "small.mkv");
    writeFileSync(tooSmall, lateTracksFile(10));
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(fixable), false);
    assert.equal(await mkvNeedsRemuxForLinearDemuxer(tooSmall), true);
    const patches = await matroskaServePatches(fixable);
    const expected = patched(file, patches);
    for (const [start, end] of [[0, file.length - 1], [5, 77], [60, file.length - 3], [file.length - TRACKS.length - 2, file.length - 1]]) {
      const chunks: Buffer[] = [];
      for await (const c of patchedFileStream(fixable, start, end, patches)) chunks.push(c as Buffer);
      assert.deepEqual([...Buffer.concat(chunks)], [...expected.subarray(start, end + 1)], `plage ${start}-${end}`);
    }
    assert.deepEqual(await matroskaServePatches(join(dir, "x.mp4")), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
