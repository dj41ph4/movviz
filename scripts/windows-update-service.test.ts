import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import { NextRequest } from "next/server";
import { queueWindowsUpdate, readWindowsUpdateProgress, wakeWindowsUpdateService, windowsUpdateAlreadyFailed } from "../src/lib/updates/windowsUpdateService";

test("update requests are complete, exclusive and contain only the target version", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-update-queue-"));
  try {
    fs.writeFileSync(path.join(directory, "heartbeat"), "alive");
    queueWindowsUpdate("1.27.07", directory);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, "request.json"), "utf8")), { version: "1.27.07" });
    assert.throws(() => queueWindowsUpdate("1.27.08", directory), /already_running/);
    assert.throws(() => queueWindowsUpdate("../evil", directory), /invalid_version/);
    assert.equal(fs.readdirSync(directory).filter((name) => name.endsWith(".tmp")).length, 0);
    fs.renameSync(path.join(directory, "request.json"), path.join(directory, "active.json"));
    assert.throws(() => queueWindowsUpdate("1.27.08", directory), /already_running/);
    fs.unlinkSync(path.join(directory, "active.json"));
    fs.rmdirSync(path.join(directory, "pending"));
    fs.utimesSync(path.join(directory, "heartbeat"), new Date(0), new Date(0));
    assert.throws(() => queueWindowsUpdate("1.27.08", directory), /unavailable/);
    assert.deepEqual(readWindowsUpdateProgress(directory), { status: "idle" });
    fs.writeFileSync(path.join(directory, "status.json"), '\uFEFF{"status":"error","error":"checksum mismatch"}');
    assert.equal(readWindowsUpdateProgress(directory).error, "checksum mismatch");
  } finally {
    for (const file of fs.readdirSync(directory, { withFileTypes: true })) {
      if (file.isDirectory()) fs.rmdirSync(path.join(directory, file.name));
      else fs.unlinkSync(path.join(directory, file.name));
    }
    fs.rmdirSync(directory);
  }
});

test("server refuses disabled automatic updates but accepts an explicit manual click", async () => {
  let queued = 0;
  let admin = true;
  const realRequire = createRequire(import.meta.url);
  const source = fs.readFileSync(new URL("../src/app/api/system/update/route.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const module = { exports: {} as { POST: (req: NextRequest) => Promise<Response> } };
  vm.runInNewContext(compiled, {
    module, exports: module.exports, process: { platform: "win32", cwd: () => "fixture" },
    require: (name: string) => {
      if (name === "node:fs") return { readFileSync: () => '{"version":"1.27.06"}' };
      if (name === "@/lib/auth/guard") return { requireAdmin: () => admin ? { id: "admin", role: "admin" } : null };
      if (name === "@/lib/settings/autoUpdate") return { isAutoUpdateEnabled: () => false };
      if (name === "@/lib/engine/bootstrap") return { stopEngineIfOutdated: async () => false };
      if (name === "@/lib/updates/windowsUpdateService") return { queueWindowsUpdate: () => { queued++; }, readWindowsUpdateProgress: () => ({ status: "idle" }), wakeWindowsUpdateService: async () => {}, windowsUpdateAlreadyFailed: () => false };
      return realRequire(name);
    },
    fetch: async () => Response.json({ tag_name: "v1.27.07", assets: [{ name: "Movviz-Setup-1.27.07.exe" }] }),
  });
  const request = (automatic: boolean) => new NextRequest("http://localhost/api/system/update", { method: "POST", body: JSON.stringify({ automatic }) });
  assert.equal((await module.exports.POST(request(true))).status, 409);
  assert.equal(queued, 0);
  assert.equal((await module.exports.POST(request(false))).status, 202);
  assert.equal(queued, 1);
  admin = false;
  assert.equal((await module.exports.POST(request(false))).status, 403);
  assert.equal(queued, 1);
});

test("client waits for completed installation and exact running version, and reports worker errors", async () => {
  const source = fs.readFileSync(new URL("../src/lib/updates/installSystemUpdate.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  for (const failing of [false, true]) {
    let reloads = 0;
    let polls = 0;
    let healthChecks = 0;
    const module = { exports: {} as { installSystemUpdate: (automatic?: boolean) => Promise<void> } };
    vm.runInNewContext(compiled, {
      module, exports: module.exports, AbortSignal,
      setTimeout: (callback: () => void) => callback(),
      window: { location: { reload: () => { reloads++; } } },
      fetch: async (url: string, options: RequestInit) => {
        if (url === "/api/system/update") {
          assert.deepEqual(JSON.parse(options.body as string), { automatic: true });
          return Response.json({ accepted: true, version: "1.27.07" }, { status: 202 });
        }
        if (url.includes("progress")) {
          polls++;
          if (failing) return Response.json({ status: "error", version: "1.27.07", error: "SHA256 mismatch", updatedAt: new Date().toISOString() });
          assert.equal(reloads, 0);
          return Response.json({ status: polls === 1 ? "installing" : "complete", version: "1.27.07" });
        }
        healthChecks++;
        return Response.json({ ok: true, version: healthChecks === 1 ? "1.27.06" : "1.27.07" });
      },
    });
    if (failing) {
      await assert.rejects(module.exports.installSystemUpdate(true), /SHA256 mismatch/);
      assert.equal(reloads, 0);
    } else {
      await module.exports.installSystemUpdate(true);
      assert.equal(reloads, 1);
      assert.equal(healthChecks, 2);
      assert.equal(polls, 3);
    }
  }
});

test("saved automatic-update preference must load before any automatic trigger", () => {
  const source = fs.readFileSync(new URL("../src/lib/settings/useAutoUpdate.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  for (const data of [undefined, { enabled: false }, { enabled: true }]) {
    const module = { exports: {} as { useAutoUpdate: () => { enabled: boolean } } };
    vm.runInNewContext(compiled, { module, exports: module.exports, require: () => () => ({ data }) });
    assert.equal(module.exports.useAutoUpdate().enabled, data?.enabled === true);
  }
});

/** The client of installSystemUpdate.ts against a scripted server and clock. */
function client(answer: (url: string, now: number) => Response | Promise<Response>) {
  const source = fs.readFileSync(new URL("../src/lib/updates/installSystemUpdate.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  let now = 1_000_000_000_000;
  const seen = { reloads: 0, steps: [] as string[], elapsed: () => now - 1_000_000_000_000 };
  const module = { exports: {} as { installSystemUpdate: (automatic: boolean, onStep: (step: { phase: string; percent?: number }) => void) => Promise<void> } };
  vm.runInNewContext(compiled, {
    module, exports: module.exports, AbortSignal,
    Date: { now: () => now, parse: Date.parse },
    setTimeout: (callback: () => void, ms: number) => { now += ms; callback(); },
    window: { location: { reload: () => { seen.reloads++; } } },
    fetch: async (url: string) => answer(url, now),
  });
  const run = () => module.exports.installSystemUpdate(false, (step) => {
    const label = step.percent === undefined ? step.phase : `${step.phase} ${step.percent}`;
    if (seen.steps.at(-1) !== label) seen.steps.push(label);
  });
  return { seen, run };
}

test("an error is shown whatever the browser clock says, and an older one is ignored", async () => {
  const old = { status: "error", version: "2.0.0", error: "old", updatedAt: "2001-01-01T00:00:00.000Z" };
  let polls = 0;
  const { seen, run } = client((url) => {
    if (url === "/api/system/update") return Response.json({ accepted: true, version: "2.0.0", previous: old.updatedAt }, { status: 202 });
    if (url.includes("healthz")) return Response.json({ ok: true, version: "1.0.0" });
    polls++;
    if (polls === 1) return Response.json(old);
    if (polls === 2) return Response.json({ status: "downloading", percent: 42, version: "2.0.0", updatedAt: "2001-01-01T00:00:05.000Z" });
    return Response.json({ status: "error", version: "2.0.0", error: "C:\\server.js (Notepad)", code: "file_in_use", restored: true, updatedAt: "2001-01-01T00:00:09.000Z" });
  });
  await assert.rejects(run(), (error: Error & { code?: string; restored?: boolean }) => error.code === "file_in_use" && error.restored === true && /Notepad/.test(error.message));
  assert.deepEqual(seen.steps, ["starting", "downloading 42"]);
  assert.equal(seen.reloads, 0);
});

test("a Movviz that never comes back is reported instead of waiting for ever", async () => {
  const { seen, run } = client((url) => {
    if (url === "/api/system/update") return Response.json({ accepted: true, version: "2.0.0", previous: null }, { status: 202 });
    throw new Error("connection refused");
  });
  await assert.rejects(run(), (error: Error & { code?: string }) => error.code === "server_unreachable");
  assert.ok(seen.elapsed() <= 13 * 60_000, `reported after ${seen.elapsed() / 60_000} min`);
  assert.deepEqual(seen.steps, ["starting", "restarting"]);
});

test("the page reloads when the new version runs, even with a closed session or a late report", async () => {
  for (const progress of [
    () => Response.json({ error: "forbidden" }, { status: 403 }),
    () => Response.json({ status: "error", version: "2.0.0", error: "no answer on the default port", updatedAt: "2002-01-01T00:00:00.000Z" }),
  ]) {
    const { seen, run } = client((url) => {
      if (url === "/api/system/update") return Response.json({ accepted: true, version: "2.0.0", previous: null }, { status: 202 });
      return url.includes("healthz") ? Response.json({ ok: true, version: "2.0.0" }) : progress();
    });
    await run();
    assert.equal(seen.reloads, 1);
  }
});

test("a stopped update service is started again, a running one is left alone", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-update-wake-"));
  const beat = path.join(directory, "heartbeat");
  try {
    let starts = 0;
    const start = async () => { starts++; fs.writeFileSync(beat, "alive"); };
    await wakeWindowsUpdateService(directory, start);
    assert.equal(starts, 1);
    await wakeWindowsUpdateService(directory, start);
    assert.equal(starts, 1);
    fs.utimesSync(beat, new Date(0), new Date(0));
    fs.writeFileSync(path.join(directory, "active.json"), "{}");
    await wakeWindowsUpdateService(directory, start);
    assert.equal(starts, 1, "never disturbed during an installation");
    assert.equal(windowsUpdateAlreadyFailed("2.0.0", directory), false);
    fs.writeFileSync(path.join(directory, "status.json"), '{"status":"error","version":"2.0.0"}');
    assert.equal(windowsUpdateAlreadyFailed("2.0.0", directory), true);
    assert.equal(windowsUpdateAlreadyFailed("2.0.1", directory), false);
    fs.writeFileSync(path.join(directory, "status.json"), '{"status":"error","version":"2.0.0","code":"file_in_use"}');
    assert.equal(windowsUpdateAlreadyFailed("2.0.0", directory), true);
    // The connection dropped: nothing was stopped, the automatic mode tries again.
    fs.writeFileSync(path.join(directory, "status.json"), '{"status":"error","version":"2.0.0","code":"download_failed"}');
    assert.equal(windowsUpdateAlreadyFailed("2.0.0", directory), false);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test("the automatic mode does not retry a refused version, and a second click follows the running update", async () => {
  const realRequire = createRequire(import.meta.url);
  const source = fs.readFileSync(new URL("../src/app/api/system/update/route.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const load = (failed: boolean, busy: boolean) => {
    const module = { exports: {} as { POST: (req: NextRequest) => Promise<Response>; GET: (req: NextRequest) => Promise<Response> } };
    vm.runInNewContext(compiled, {
      module, exports: module.exports, Error, process: { platform: "win32", cwd: () => "fixture" },
      require: (name: string) => {
        if (name === "node:fs") return { readFileSync: () => '{"version":"1.0.0"}' };
        if (name === "@/lib/auth/guard") return { requireAdmin: () => ({ id: "admin", role: "admin" }) };
        if (name === "@/lib/settings/autoUpdate") return { isAutoUpdateEnabled: () => true };
        if (name === "@/lib/engine/bootstrap") return { stopEngineIfOutdated: async () => false };
        if (name === "@/lib/updates/windowsUpdateService") return {
          queueWindowsUpdate: () => { if (busy) throw new Error("update_already_running"); },
          readWindowsUpdateProgress: () => ({ status: "installing", version: "2.0.0", updatedAt: "2001-01-01T00:00:00.000Z" }),
          wakeWindowsUpdateService: async () => {}, windowsUpdateAlreadyFailed: () => failed,
        };
        return realRequire(name);
      },
      fetch: async () => Response.json({ tag_name: "v2.0.0", assets: [{ name: "Movviz-Setup-2.0.0.exe", browser_download_url: "https://example.invalid/setup" }] }),
    });
    return module.exports;
  };
  const post = (automatic: boolean) => new NextRequest("http://localhost/api/system/update", { method: "POST", body: JSON.stringify({ automatic }) });
  assert.equal((await load(true, false).POST(post(true))).status, 409);
  assert.equal((await load(true, false).POST(post(false))).status, 202);
  assert.equal((await load(false, false).POST(post(true))).status, 202);
  const second = await load(false, true).POST(post(false));
  assert.equal(second.status, 202);
  assert.deepEqual(await second.json(), { accepted: true, version: "2.0.0" });
  const info = await (await load(false, false).GET(new NextRequest("http://localhost/api/system/update"))).json();
  assert.equal(info.progress.status, "installing");
});

test("every reason given by the Windows scripts has a text in the five languages", async () => {
  const directory = new URL("../packaging/windows/installer/", import.meta.url);
  const codes = new Set<string>(["server_unreachable", "update_timeout"]);
  for (const file of ["payload.ps1", "update-worker.ps1", "update-service.ps1"]) {
    const text = fs.readFileSync(new URL(file, directory), "utf8");
    for (const match of text.matchAll(/New-UpdateFailure '(\w+)'|code = '(\w+)'|\$code = '(\w+)'|FailureCode \$\w+ '(\w+)'/g)) codes.add(match.slice(1).find(Boolean)!);
  }
  assert.ok(codes.has("file_in_use") && codes.has("interrupted") && codes.has("checksum_mismatch"));
  const known = fs.readFileSync(new URL("../src/lib/updates/updateText.ts", import.meta.url), "utf8");
  for (const locale of ["fr", "en", "de", "it", "nl"]) {
    const dictionary = Object.values(await import(`../src/i18n/locales/${locale}.ts`)).find((value) => (value as { update?: unknown }).update) as { update: { failedReason: Record<string, string> } };
    for (const code of codes) {
      if (code === "already_running") continue; // two installers at once: generic text
      assert.ok(dictionary.update.failedReason[code], `${locale}: ${code}`);
      assert.ok(known.includes(`"${code}"`), `updateText.ts: ${code}`);
    }
  }
});
