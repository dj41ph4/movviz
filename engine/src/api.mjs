import { readFileSync } from "node:fs";
import { join as joinPath } from "node:path";
import http from "node:http";
import { ENGINE_PORT, ENGINE_HOST, ENGINE_TOKEN, HOSTNAME } from "./config.mjs";
import { getLogs } from "./logger.mjs";

/** Version of the build this engine process was started from (read once: an in-place update replaces package.json underneath it). */
const APP_VERSION = (() => {
  try { return JSON.parse(readFileSync(joinPath(process.cwd(), "package.json"), "utf8")).version ?? null; } catch { return null; }
})();

/**
 * Minimal JSON REST API over Node's built-in http — no framework, all original.
 * Bound to loopback; the Movviz web app proxies to it, so browsers never reach
 * the engine directly. An optional shared token adds defense in depth.
 */

const started = Date.now();

function send(res, status, body) {
  const json = JSON.stringify(body ?? {});
  res.writeHead(status, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(json),
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
  });
}

export function createApiServer(engine) {
  let activeMutations = 0;
  const server = http.createServer(async (req, res) => {
    let trackedMutation = false;
    try {
      if (ENGINE_TOKEN && req.headers["x-movviz-token"] !== ENGINE_TOKEN) {
        return send(res, 401, { error: "unauthorized" });
      }

      const url = new URL(req.url, `http://${req.headers.host}`);
      const parts = url.pathname.split("/").filter(Boolean);
      const method = req.method;

      if (method === "POST" && parts.length === 1 && parts[0] === "factory-reset") {
        if (activeMutations) return send(res, 409, { error: "engine_busy" });
        try { await engine.factoryReset(); return send(res, 200, { ok: true }); }
        catch (error) { return send(res, 409, { error: error.message }); }
      }
      if (method !== "GET" && engine._factoryResetInProgress) return send(res, 503, { error: "factory_reset_in_progress" });
      if (method !== "GET") { activeMutations++; trackedMutation = true; }

      if (parts[0] === "client-restart" && parts.length === 1) {
        if (method === "POST") {
          engine.restartClients();
          return send(res, 202, engine.clientRestart);
        }
        if (method === "GET") return send(res, 200, engine.clientRestart);
      }
      if (method !== "GET" && engine._preserveRestartState) {
        return send(res, 503, { error: "client_restart_pending" });
      }

      // GET /health
      if (method === "GET" && parts[0] === "health") {
        const cpu = process.cpuUsage();
        return send(res, 200, {
          status: "ok",
          hostname: HOSTNAME,
          uptimeMs: Date.now() - started,
          started: engine.started,
          capabilities: { episodePlacementV1: true, episodePresentationV1: true },
          // Lets the web server spot an engine left running from an older
          // version after an in-place update (see src/lib/engine/bootstrap.ts).
          pid: process.pid,
          appVersion: APP_VERSION,
          // Resource footprint, so the Diagnostics panel can show which
          // process (web vs engine) is actually eating the machine.
          rssBytes: process.memoryUsage().rss,
          cpuMs: Math.round((cpu.user + cpu.system) / 1000),
        });
      }

      // GET /stats
      if (method === "GET" && parts[0] === "stats") {
        return send(res, 200, engine.stats());
      }

      // GET /logs — recent engine console output, for diagnosing issues without shell access to the host.
      if (method === "GET" && parts[0] === "logs") {
        return send(res, 200, { logs: getLogs() });
      }

      // GET /client-type
      if (method === "GET" && parts[0] === "client-type") {
        return send(res, 200, { clientType: engine._clientType });
      }

      // POST /client-type — switch backend (webtorrent|native)
      if (method === "POST" && parts[0] === "client-type") {
        const body = await readBody(req);
        try {
          await engine.setClientType(body.clientType);
          return send(res, 200, { clientType: engine._clientType });
        } catch (e) {
          return send(res, 400, { error: e.message });
        }
      }

      // /instances
      if (parts[0] === "instances") {
        if (method === "GET" && parts.length === 1) {
          return send(res, 200, { instances: engine.instancesInfo() });
        }
        if (method === "PATCH" && parts[1]) {
          const patch = await readBody(req);
          try {
            const cfg = engine.patchInstance(parts[1], patch);
            return cfg ? send(res, 200, cfg) : send(res, 404, { error: "no such instance" });
          } catch (e) {
            return send(res, 400, { error: e.message });
          }
        }
      }

      // /torrents
      if (parts[0] === "torrents") {
        if (method === "GET" && parts.length === 1) {
          return send(res, 200, { torrents: engine.listTorrents() });
        }
        if (method === "POST" && parts[1] === "clear-finished") {
          const cleared = await engine.clearFinished();
          return send(res, 200, { cleared });
        }
        if (method === "POST" && parts.length === 1) {
          const body = await readBody(req);
          // A .torrent file arrives base64-encoded; decode to a Buffer that
          // WebTorrent parses directly. Otherwise it's a magnet/URL/infohash.
          const torrentId = body.torrentFile
            ? Buffer.from(body.torrentFile, "base64")
            : body.torrentId ?? body.magnetURI ?? body.magnet;
          try {
            const t = await engine.add({
              torrentId,
              category: body.category,
              instanceId: body.instanceId,
              sequential: body.sequential,
              paused: body.paused,
              libraryRef: body.libraryRef,
              title: body.title,
              year: body.year,
              episodeTarget: body.episodeTarget,
              episodeTargets: body.episodeTargets,
              rejectMissingSeriesPack: body.rejectMissingSeriesPack === true,
              autoPackReleaseTitle: body.autoPackReleaseTitle,
            });
            return send(res, 201, t);
          } catch (e) {
            return send(res, 400, { error: e.message });
          }
        }
        const infoHash = parts[1];
        if (infoHash) {
          if (method === "POST" && parts[2] === "retry-episode-placement") {
            try { return send(res, 200, await engine.retryEpisodePlacementImport(infoHash)); }
            catch (error) { return send(res, 409, { error: error.message }); }
          }
          if (method === "GET" && parts.length === 2) {
            const d = engine.detail(infoHash);
            return d ? send(res, 200, d) : send(res, 404, { error: "not found" });
          }
          if (method === "DELETE") {
            const deleteData = url.searchParams.get("deleteData") === "1" ||
              url.searchParams.get("deleteData") === "true";
            const ok = await engine.remove(infoHash, deleteData);
            return send(res, ok ? 200 : 404, { removed: ok });
          }
          if (method === "POST" && parts[2] === "pause") {
            const ok = await engine.pause(infoHash);
            return send(res, ok ? 200 : 409, { ok });
          }
          if (method === "POST" && parts[2] === "resume") {
            const ok = await engine.resume(infoHash);
            return send(res, ok ? 200 : 409, { ok });
          }
          if (method === "POST" && parts[2] === "restart") {
            return send(res, 200, { ok: await engine.restart(infoHash) });
          }
          if (method === "POST" && parts[2] === "seed") {
            const body = await readBody(req);
            const on = body.on !== false;
            const ok = on ? await engine.startSeeding(infoHash) : await engine.stopSeeding(infoHash);
            return send(res, ok ? 200 : 409, { ok });
          }
          if (method === "POST" && parts[2] === "sequential") {
            const body = await readBody(req);
            return send(res, 200, { ok: engine.setSequential(infoHash, body.on ?? true) });
          }
          if (method === "POST" && parts[2] === "files") {
            const body = await readBody(req);
            return send(res, 200, { ok: engine.setFilePriorities(infoHash, body.priorities ?? []) });
          }
          if (method === "POST" && parts[2] === "priority") {
            const body = await readBody(req);
            return send(res, 200, { ok: engine.setPriority(infoHash, body.priority) });
          }
        }
      }

      send(res, 404, { error: "not found" });
    } catch (e) {
      console.error("[engine:api] error:", e);
      send(res, 500, { error: "internal error" });
    } finally {
      if (trackedMutation) activeMutations--;
    }
  });

  return {
    listen: () =>
      new Promise((resolve) => server.listen(ENGINE_PORT, ENGINE_HOST, resolve)),
    close: () => new Promise((resolve) => server.close(resolve)),
    server,
  };
}
