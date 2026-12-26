import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";

export interface WindowsUpdateProgress {
  status: "idle" | "queued" | "downloading" | "installing" | "verifying" | "complete" | "error";
  version?: string;
  error?: string;
  updatedAt?: string;
  /** Download progress, 0-99. */
  percent?: number;
  /** Machine-readable reason of an error, translated by the interface. */
  code?: string;
  /** After an error: a complete Movviz is in place (nothing changed, or the previous version was put back). */
  restored?: boolean;
}

export function updateServiceDirectory(): string {
  // Separate from Movviz's users-modify data directory: only SYSTEM/admins
  // may enqueue privileged installations. Created by the Windows installer.
  return path.join(process.env.ProgramData ?? "C:\\ProgramData", "MovvizUpdater");
}

export function readWindowsUpdateProgress(directory = updateServiceDirectory()): WindowsUpdateProgress {
  try {
    return JSON.parse(fs.readFileSync(path.join(directory, "status.json"), "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return { status: "idle" };
  }
}

function heartbeatIsFresh(directory: string): boolean {
  try { return Date.now() - fs.statSync(path.join(directory, "heartbeat")).mtimeMs <= 30_000; } catch { return false; }
}

/** Movviz runs as LocalSystem: it can start the update service again when it
 *  was stopped or crashed, instead of asking the person to open services.msc. */
export async function wakeWindowsUpdateService(directory = updateServiceDirectory(), start: () => Promise<void> = startUpdateService): Promise<void> {
  if (heartbeatIsFresh(directory) || fs.existsSync(path.join(directory, "active.json"))) return;
  await start();
  for (let i = 0; i < 40 && !heartbeatIsFresh(directory); i++) await new Promise((resolve) => setTimeout(resolve, 500));
}

function startUpdateService(): Promise<void> {
  const sc = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "sc.exe");
  return new Promise((resolve) => execFile(sc, ["start", "MovvizUpdate"], { windowsHide: true, timeout: 10_000 }, () => resolve()));
}

/** The automatic mode must not stop Movviz again and again for a version that
 *  this computer has just refused. A failed download has stopped nothing: it is
 *  tried again. A click by the person is always accepted. */
export function windowsUpdateAlreadyFailed(version: string, directory = updateServiceDirectory()): boolean {
  const last = readWindowsUpdateProgress(directory);
  return last.status === "error" && last.version === version && last.code !== "download_failed";
}

export function queueWindowsUpdate(version: string, directory = updateServiceDirectory()): void {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("invalid_version");
  if (fs.existsSync(path.join(directory, "active.json"))) throw new Error("update_already_running");
  if (!heartbeatIsFresh(directory)) throw new Error("update_service_unavailable");
  const slot = path.join(directory, "pending");
  try { fs.mkdirSync(slot); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("update_already_running");
    throw error;
  }
  const temporary = path.join(slot, `${randomUUID()}.tmp`);
  let queued = false;
  try {
    fs.writeFileSync(temporary, JSON.stringify({ version }), { flag: "wx" });
    // Publish the complete request atomically, without replacing an existing
    // request. No executable path, URL, or shell command crosses this boundary.
    fs.linkSync(temporary, path.join(directory, "request.json"));
    queued = true;
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    if (!queued) fs.rmdirSync(slot);
  }
}
