import { stopEngineIfOutdated } from "@/lib/engine/bootstrap";
import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { requireAdmin } from "@/lib/auth/guard";
import { queueWindowsUpdate, readWindowsUpdateProgress, wakeWindowsUpdateService, windowsUpdateAlreadyFailed } from "@/lib/updates/windowsUpdateService";
import { isAutoUpdateEnabled } from "@/lib/settings/autoUpdate";

const REPO_OWNER = "dj41ph4";
const REPO_NAME = "movviz";
const GITHUB_API = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`;

function getCurrentVersion(): string {
  const pkgPath = path.join(process.cwd(), "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  return pkg.version;
}

async function getLatestRelease(): Promise<{
  tag_name: string;
  name: string;
  body: string;
  html_url: string;
  assets: { name: string; browser_download_url: string; size: number }[];
} | null> {
  try {
    const res = await fetch(GITHUB_API, {
      headers: { accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/, "").split(".").map(Number);
  const pb = b.replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return 0;
}

// A Docker container is also `process.platform === "linux"`, but has no
// systemd to restart it and its filesystem is typically ephemeral/managed
// by the image, not this native-install layout — self-updating in place
// there would be actively wrong (nothing durable, nothing to restart it).
// /.dockerenv is Docker's own long-standing container marker file, created
// unconditionally by the container runtime, not something this app sets.
function isNativeLinuxInstall(): boolean {
  return process.platform === "linux" && !fs.existsSync("/.dockerenv");
}

// macOS: only the layout packaging/macos/install.sh lays down (its version
// marker two levels above .next/standalone, launchd KeepAlive to respawn it)
// self-updates — a dev checkout run on a Mac must never overwrite itself.
function isNativeMacInstall(): boolean {
  return process.platform === "darwin" && fs.existsSync(path.join(process.cwd(), "..", "..", ".movviz-version"));
}

/** Release asset of a native tarball install, null where none applies. */
function nativeTarballAsset(): string | null {
  if (isNativeLinuxInstall()) return "movviz-linux-x64.tar.gz";
  if (isNativeMacInstall()) return "movviz-macos.tar.gz";
  return null;
}

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (req.nextUrl.searchParams.get("progress") === "1") {
    return NextResponse.json(process.platform === "win32" ? readWindowsUpdateProgress() : { status: "idle" });
  }
  const currentVersion = getCurrentVersion();
  const latest = await getLatestRelease();

  const oneClickSupported = process.platform === "win32" || nativeTarballAsset() !== null;

  if (!latest) {
    return NextResponse.json({
      currentVersion,
      latestVersion: null,
      updateAvailable: false,
      platform: process.platform,
      oneClickSupported,
      releaseNotes: null,
      downloadUrl: null,
    });
  }

  const latestVersion = latest.tag_name.replace(/^v/, "");
  const updateAvailable = compareVersions(latestVersion, currentVersion) > 0;

  const installerAsset = process.platform === "win32"
    ? latest.assets.find((a) => a.name.startsWith("Movviz-Setup-") && a.name.endsWith(".exe"))
    : latest.assets.find((a) => a.name === (process.platform === "darwin" ? "movviz-macos.tar.gz" : "movviz-linux-x64.tar.gz"));

  return NextResponse.json({
    currentVersion,
    latestVersion: updateAvailable ? latestVersion : null,
    updateAvailable,
    platform: process.platform,
    oneClickSupported,
    releaseNotes: latest.body,
    downloadUrl: installerAsset?.browser_download_url ?? null,
    ...(process.platform === "win32" ? { progress: readWindowsUpdateProgress() } : {}),
    releaseUrl: latest.html_url,
  });
}

async function updateWindows(latestVersion: string, latest: NonNullable<Awaited<ReturnType<typeof getLatestRelease>>>) {
  const installerAsset = latest.assets.find((a) =>
    a.name.startsWith("Movviz-Setup-") && a.name.endsWith(".exe")
  );
  if (!installerAsset) {
    return NextResponse.json({ error: "no_installer" }, { status: 404 });
  }

  const SAFE_NAME_RE = /^Movviz-Setup-\d+\.\d+\.\d+\.exe$/;
  if (!SAFE_NAME_RE.test(installerAsset.name)) {
    return NextResponse.json({ error: "invalid_installer_name" }, { status: 400 });
  }

  await wakeWindowsUpdateService();
  // The page recognises the new states by comparison with this one, on the
  // server's own clock.
  const previous = readWindowsUpdateProgress().updatedAt ?? null;
  try {
    queueWindowsUpdate(latestVersion);
  } catch (error) {
    // Another tab or the automatic mode was faster: follow that update.
    if (!(error instanceof Error) || error.message !== "update_already_running") throw error;
    const running = readWindowsUpdateProgress();
    return NextResponse.json({ accepted: true, version: running.version ?? latestVersion }, { status: 202 });
  }
  return NextResponse.json({ accepted: true, version: latestVersion, previous }, { status: 202 });
}

// Downloads the pre-built tarball (linux-release-build.yml, or
// macos-release-build.yml on a Mac) and extracts it OVER the currently-running
// .next/standalone directory — safe on Linux and macOS (unlike Windows, an open/mapped file's inode stays valid after being
// replaced; the running process keeps working off the old inode until it
// exits). Deliberately does NOT restart the service itself: this process IS
// the service, and movviz.service's `Restart=always` (packaging/linux/
// movviz.service) respawns it automatically on a clean exit, picking up the
// freshly-extracted code — no root/systemctl access needed at update time,
// only at initial install (see install.sh). On macOS launchd's KeepAlive
// (packaging/macos/com.movviz.server.plist) plays the same role.
async function updateTarball(assetName: string, latestVersion: string, latest: NonNullable<Awaited<ReturnType<typeof getLatestRelease>>>) {
  const asset = latest.assets.find((a) => a.name === assetName);
  if (!asset) {
    return NextResponse.json({ error: "no_installer" }, { status: 404 });
  }

  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const execFileAsync = promisify(execFile);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-update-"));
  const tarballPath = path.join(tempDir, assetName);

  const res = await fetch(asset.browser_download_url);
  if (!res.ok) throw new Error("download failed");
  const buffer = await res.arrayBuffer();
  fs.writeFileSync(tarballPath, Buffer.from(buffer));

  await execFileAsync("tar", ["-xzf", tarballPath, "-C", tempDir]);
  const extractedDir = path.join(tempDir, "movviz");
  if (!fs.existsSync(extractedDir)) throw new Error("unexpected archive layout");

  // cwd is already .next/standalone (server.js's own working directory) —
  // swap its contents in place rather than the parent .next dir, so a
  // process still holding the old server.js open never sees a moved-away
  // parent directory mid-request.
  const standaloneDir = process.cwd();
  if (!fs.existsSync(path.join(extractedDir, "server.js"))) throw new Error("archive without server.js");
  // Stage next to the live folder (same volume: the temp dir can sit on
  // another one, where rename fails with EXDEV) and swap by renames, so a
  // failure at any step leaves a working install instead of none.
  const staged = `${standaloneDir}.new`;
  const previous = `${standaloneDir}.old`;
  fs.rmSync(staged, { recursive: true, force: true });
  fs.rmSync(previous, { recursive: true, force: true });
  try {
    fs.renameSync(extractedDir, staged);
  } catch {
    fs.cpSync(extractedDir, staged, { recursive: true, verbatimSymlinks: true });
  }
  fs.renameSync(standaloneDir, previous);
  try {
    fs.renameSync(staged, standaloneDir);
  } catch (e) {
    fs.renameSync(previous, standaloneDir);
    throw e;
  }
  fs.rmSync(previous, { recursive: true, force: true, maxRetries: 3 });
  // The detached engine would keep running the old code: stop it now
  // (it saves its queue on SIGTERM); the restarted server starts the new one.
  await stopEngineIfOutdated(true).catch(() => false);
  // standaloneDir = /opt/movviz/.next/standalone → version file lives at
  // /opt/movviz/.movviz-version, two levels up (see install.sh's VERSION_FILE).
  const versionFilePath = path.join(standaloneDir, "..", "..", ".movviz-version");
  fs.writeFileSync(versionFilePath, latestVersion);
  fs.rmSync(tempDir, { recursive: true, force: true });

  // Respond BEFORE exiting — the client's fetch must resolve, and the
  // banner's own polling loop already expects the connection to drop
  // shortly after (see UpdateAvailableBanner.tsx, same contract as Windows).
  setTimeout(() => process.exit(0), 500);
  return NextResponse.json({ success: true, version: latestVersion });
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const options = await req.json().catch(() => ({}));
  if (options?.automatic === true && !isAutoUpdateEnabled()) {
    return NextResponse.json({ error: "auto_update_disabled" }, { status: 409 });
  }
  const isWindows = process.platform === "win32";
  const tarballAsset = nativeTarballAsset();
  if (!isWindows && !tarballAsset) {
    return NextResponse.json({ error: "unsupported_platform" }, { status: 400 });
  }
  const currentVersion = getCurrentVersion();
  const latest = await getLatestRelease();

  if (!latest) {
    return NextResponse.json({ error: "no_release" }, { status: 404 });
  }

  const latestVersion = latest.tag_name.replace(/^v/, "");
  if (compareVersions(latestVersion, currentVersion) <= 0) {
    return NextResponse.json({ error: "already_latest" }, { status: 400 });
  }

  if (isWindows && options?.automatic === true && windowsUpdateAlreadyFailed(latestVersion)) {
    return NextResponse.json({ error: "previous_attempt_failed" }, { status: 409 });
  }

  try {
    return isWindows ? await updateWindows(latestVersion, latest) : await updateTarball(tarballAsset!, latestVersion, latest);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
