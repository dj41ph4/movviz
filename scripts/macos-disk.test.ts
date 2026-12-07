import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import { NextRequest } from "next/server";
import { canOfferPreparation, classifyFilesystem, isExternalDisk, isValidVolumeName } from "../src/lib/system/macDisk";

test("a Mac cannot write NTFS, and exFAT/FAT32 work without hard links", () => {
  assert.equal(classifyFilesystem("ntfs", false), "readonly");
  assert.equal(classifyFilesystem("ntfs", true), "readonly");
  assert.equal(classifyFilesystem("exfat", true), "limited");
  assert.equal(classifyFilesystem("msdos", true), "limited");
  assert.equal(classifyFilesystem("apfs", true), "ok");
  assert.equal(classifyFilesystem("hfs", true), "ok");
  assert.equal(classifyFilesystem("apfs", false), "readonly");
  assert.equal(classifyFilesystem("smbfs", true), "unknown");
});

test("only an external, non-startup disk with a problem file system is offered for erasing", () => {
  const ntfs = [{ content: "Microsoft Basic Data" }];
  const external = { verdict: "readonly" as const, external: true, wholeDisk: "disk4", filesystem: "ntfs", partitions: ntfs };
  assert.equal(canOfferPreparation(external, ["disk3", "disk0"]), true);
  // Not plugged in (built-in SSD, second internal drive): never.
  assert.equal(canOfferPreparation({ ...external, external: false }, ["disk3"]), false);
  // The startup disk or the physical store under its APFS container: never, even if it looked external.
  assert.equal(canOfferPreparation(external, ["disk3", "disk4"]), false);
  // Already a Mac disk (APFS/HFS+: Time Machine, bootable copy…): never, even with an NTFS partition beside it.
  for (const content of ["Apple_APFS", "Apple_HFS", "Apple_Boot"]) {
    assert.equal(canOfferPreparation({ ...external, partitions: [...ntfs, { content }] }, ["disk3"]), false, content);
  }
  // Nothing wrong with the file system: nothing to offer.
  assert.equal(canOfferPreparation({ ...external, verdict: "ok", filesystem: "apfs" }, ["disk3"]), false);
  assert.equal(canOfferPreparation({ ...external, verdict: "readonly", filesystem: "apfs" }, ["disk3"]), false);
  // Only whole disks.
  assert.equal(canOfferPreparation({ ...external, wholeDisk: "disk4s2" }, ["disk3"]), false);
  assert.equal(canOfferPreparation({ ...external, verdict: "limited", filesystem: "exfat" }, ["disk3"]), true);
});

test("plugged-in disks are recognised even when macOS calls a Thunderbolt enclosure internal", () => {
  assert.equal(isExternalDisk({ Internal: false }), true); // USB
  assert.equal(isExternalDisk({ Internal: true, Ejectable: true }), true); // Thunderbolt enclosure
  assert.equal(isExternalDisk({ Internal: true, RemovableMediaOrExternalDevice: true }), true);
  assert.equal(isExternalDisk({ Internal: true, Ejectable: false, RemovableMediaOrExternalDevice: false, RemovableMedia: false }), false); // built-in SSD
  assert.equal(isExternalDisk({}), false); // unknown: treated as not external
});

test("disk names are safe for diskutil and the helper", () => {
  for (const name of ["Movviz", "Films 4K", "Media_2", "a"]) assert.equal(isValidVolumeName(name), true, name);
  for (const name of ["", " Movviz", "Movviz ", "../x", "Movviz;rm", "x".repeat(28), "Médias"]) assert.equal(isValidVolumeName(name), false, name);
});

const realRequire = createRequire(import.meta.url);
const source = fs.readFileSync(new URL("../src/app/api/setup/disk/route.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;

type Volume = { volumeName: string; wholeDisk: string; canPrepare: boolean };
function loadRoute(volumes: Record<string, Volume | null>, platform = "darwin") {
  const prepared: string[][] = [];
  const module = { exports: {} as { GET: (r: NextRequest) => Promise<Response>; POST: (r: NextRequest) => Promise<Response> } };
  vm.runInNewContext(compiled, {
    module, exports: module.exports,
    process: { platform, cwd: () => "/opt/movviz/.next/standalone", env: { MOVVIZ_CONFIG_DIR: "/Users/Shared/Movviz" } },
    require: (name: string) => {
      if (name === "@/lib/auth/guard") return { requireAdmin: () => ({ id: "admin", role: "admin" }) };
      if (name === "@/lib/system/macDisk") return {
        hasFullDiskAccess: () => true,
        isValidVolumeName: (n: string) => /^[A-Za-z0-9][A-Za-z0-9 _-]{0,26}$/.test(n),
        preparationAvailable: () => platform === "darwin",
        macVolumeForPath: async (p: string) => volumes[p] ?? volumes["*"] ?? null,
        listMacExternalDisks: async () => [],
        prepareMacDisk: async (disk: string, name: string) => { prepared.push([disk, name]); return `/Volumes/${name}`; },
      };
      return realRequire(name);
    },
  });
  const post = (body: unknown) => module.exports.POST(new NextRequest("http://localhost/api/setup/disk", { method: "POST", body: JSON.stringify(body) }));
  return { route: module.exports, post, prepared };
}

test("nothing is offered outside macOS", async () => {
  const { route } = loadRoute({}, "linux");
  assert.deepEqual(await (await route.GET(new NextRequest("http://localhost/api/setup/disk?path=/mnt/media"))).json(), { supported: false });
});

test("erasing needs the current name typed back, and never touches Movviz's own disk", async () => {
  const ntfs = { volumeName: "WD Elements", wholeDisk: "disk4", canPrepare: true };
  const system = { volumeName: "Macintosh HD", wholeDisk: "disk3", canPrepare: false };
  let ctx = loadRoute({ "/Volumes/WD Elements/Films": ntfs, "*": system });
  let res = await ctx.post({ path: "/Volumes/WD Elements/Films", newName: "Movviz", confirmName: "wd elements" });
  assert.equal((await res.json()).error, "confirmation_mismatch");
  assert.equal(ctx.prepared.length, 0);
  res = await ctx.post({ path: "/Volumes/WD Elements/Films", newName: "Movviz", confirmName: "WD Elements" });
  assert.deepEqual(await res.json(), { ok: true, mountPoint: "/Volumes/Movviz" });
  assert.deepEqual(ctx.prepared, [["disk4", "Movviz"]]);

  // Movviz's settings live on that same disk: refused.
  ctx = loadRoute({ "/Volumes/WD Elements/Films": ntfs, "*": ntfs });
  res = await ctx.post({ path: "/Volumes/WD Elements/Films", newName: "Movviz", confirmName: "WD Elements" });
  assert.equal((await res.json()).error, "holds_movviz");
  assert.equal(ctx.prepared.length, 0);

  // A disk that is no longer preparable (swapped, internal) is refused, whatever the page showed.
  ctx = loadRoute({ "*": system });
  res = await ctx.post({ path: "/Volumes/WD Elements/Films", newName: "Movviz", confirmName: "WD Elements" });
  assert.equal((await res.json()).error, "not_preparable");
  assert.equal(ctx.prepared.length, 0);
});

test("an unnamed disk is confirmed by typing its identifier", async () => {
  const unnamed = { volumeName: "", wholeDisk: "disk5", canPrepare: true };
  const ctx = loadRoute({ "/Volumes/Untitled": unnamed, "*": { volumeName: "Macintosh HD", wholeDisk: "disk3", canPrepare: false } });
  assert.equal((await (await ctx.post({ path: "/Volumes/Untitled", newName: "Movviz", confirmName: "" })).json()).error, "confirmation_mismatch");
  assert.equal((await (await ctx.post({ path: "/Volumes/Untitled", newName: "Movviz", confirmName: "disk5" })).json()).ok, true);
});
