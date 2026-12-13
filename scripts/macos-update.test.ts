import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import { NextRequest } from "next/server";

const realRequire = createRequire(import.meta.url);
const routeSource = fs.readFileSync(new URL("../src/app/api/system/update/route.ts", import.meta.url), "utf8");
const routeCompiled = ts.transpileModule(routeSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;

type Route = {
  GET: (req: NextRequest) => Promise<Response>;
  POST: (req: NextRequest) => Promise<Response>;
};

/** Loads the update route as if it ran on `platform`, with the installer's
 *  version marker present or not (two levels above .next/standalone). */
function loadRoute(platform: string, installedMarker: boolean): Route {
  const cwd = "/opt/movviz/.next/standalone";
  const marker = path.join(cwd, "..", "..", ".movviz-version");
  const module = { exports: {} as Route };
  vm.runInNewContext(routeCompiled, {
    module, exports: module.exports, process: { platform, cwd: () => cwd },
    require: (name: string) => {
      if (name === "node:fs") return { readFileSync: () => '{"version":"1.29.27"}', existsSync: (p: string) => installedMarker && p === marker };
      if (name === "@/lib/auth/guard") return { requireAdmin: () => ({ id: "admin", role: "admin" }) };
      if (name === "@/lib/settings/autoUpdate") return { isAutoUpdateEnabled: () => true };

      if (name === "@/lib/engine/bootstrap") return { stopEngineIfOutdated: async () => false };
      if (name === "@/lib/updates/windowsUpdateService") return { queueWindowsUpdate: () => {}, readWindowsUpdateProgress: () => ({ status: "idle" }) };
      return realRequire(name);
    },
    fetch: async () => Response.json({
      tag_name: "v1.29.28", name: "v1.29.28", body: "", html_url: "https://example.invalid/release",
      assets: [
        { name: "movviz-linux-x64.tar.gz", browser_download_url: "https://example.invalid/linux", size: 1 },
        { name: "movviz-macos.tar.gz", browser_download_url: "https://example.invalid/macos", size: 1 },
      ],
    }),
  });
  return module.exports;
}

test("an installed Mac updates in one click from the macOS archive", async () => {
  const info = await (await loadRoute("darwin", true).GET(new NextRequest("http://localhost/api/system/update"))).json();
  assert.equal(info.platform, "darwin");
  assert.equal(info.oneClickSupported, true);
  assert.equal(info.updateAvailable, true);
  assert.equal(info.downloadUrl, "https://example.invalid/macos");
});

test("a development checkout on a Mac never overwrites itself", async () => {
  const route = loadRoute("darwin", false);
  const info = await (await route.GET(new NextRequest("http://localhost/api/system/update"))).json();
  assert.equal(info.oneClickSupported, false);
  const post = await route.POST(new NextRequest("http://localhost/api/system/update", { method: "POST", body: "{}" }));
  assert.equal(post.status, 400);
  assert.equal((await post.json()).error, "unsupported_platform");
});

test("Linux keeps its own archive", async () => {
  const info = await (await loadRoute("linux", false).GET(new NextRequest("http://localhost/api/system/update"))).json();
  assert.equal(info.oneClickSupported, true);
  assert.equal(info.downloadUrl, "https://example.invalid/linux");
});

test("after a tarball update the page reloads only once the new version answers", async () => {
  const source = fs.readFileSync(new URL("../src/lib/updates/installSystemUpdate.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  let reloads = 0;
  let healthChecks = 0;
  const module = { exports: {} as { installSystemUpdate: (automatic?: boolean) => Promise<void> } };
  vm.runInNewContext(compiled, {
    module, exports: module.exports, AbortSignal, Date,
    setTimeout: (callback: () => void) => callback(),
    window: { location: { reload: () => { reloads++; } } },
    fetch: async (url: string) => {
      if (url === "/api/system/update") return Response.json({ success: true, version: "1.29.28" });
      healthChecks++;
      if (healthChecks === 1) throw new Error("restarting");
      return Response.json({ ok: true, version: healthChecks === 2 ? "1.29.27" : "1.29.28" });
    },
  });
  await module.exports.installSystemUpdate();
  assert.equal(healthChecks, 3);
  assert.equal(reloads, 1);
});
