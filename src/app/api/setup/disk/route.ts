import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { hasFullDiskAccess, isValidVolumeName, listMacExternalDisks, macVolumeForPath, prepareMacDisk, preparationAvailable } from "@/lib/system/macDisk";

export const dynamic = "force-dynamic";

/**
 * macOS only — the external disks plugged in (GET ?list=1), the disk behind a
 * media folder (GET ?path=), and preparing an unsuitable external disk for
 * Movviz (POST). Anywhere else GET answers `{ supported: false }` and the
 * setup wizard shows nothing.
 */
export async function GET(req: NextRequest) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (process.platform !== "darwin") return NextResponse.json({ supported: false });
  if (req.nextUrl.searchParams.get("list") === "1") {
    const disks = await listMacExternalDisks().catch(() => []);
    return NextResponse.json({ supported: true, disks, preparationAvailable: preparationAvailable(), fullDiskAccess: hasFullDiskAccess() });
  }
  const input = req.nextUrl.searchParams.get("path")?.trim() ?? "";
  if (!input || !path.isAbsolute(input)) return NextResponse.json({ error: "invalid_path" }, { status: 400 });
  try {
    const volume = await macVolumeForPath(input);
    return NextResponse.json({ supported: true, volume, canPrepare: !!volume?.canPrepare && preparationAvailable(), fullDiskAccess: hasFullDiskAccess() });
  } catch {
    return NextResponse.json({ supported: true, volume: null, canPrepare: false, fullDiskAccess: hasFullDiskAccess() });
  }
}

/** Movviz's own folders: a disk holding them is never erased. */
function ownFolders(): string[] {
  return [process.cwd(), process.env.MOVVIZ_CONFIG_DIR, process.env.MOVVIZ_DATA_DIR].filter((p): p is string => !!p);
}

export async function POST(req: NextRequest) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!preparationAvailable()) return NextResponse.json({ error: "unsupported" }, { status: 400 });
  const body = await req.json().catch(() => null);
  const target = typeof body?.path === "string" ? body.path.trim() : "";
  const confirmName = typeof body?.confirmName === "string" ? body.confirmName : "";
  const newName = typeof body?.newName === "string" ? body.newName.trim() : "";
  if (!target || !path.isAbsolute(target)) return NextResponse.json({ error: "invalid_path" }, { status: 400 });
  if (!isValidVolumeName(newName)) return NextResponse.json({ error: "invalid_name" }, { status: 400 });

  // Re-read the disk now: what the page showed may be stale (disk swapped).
  const volume = await macVolumeForPath(target).catch(() => null);
  if (!volume?.canPrepare) return NextResponse.json({ error: "not_preparable" }, { status: 400 });
  // The person typed the CURRENT name of the disk they are about to erase
  // (its identifier, e.g. disk4, when the disk has no name).
  if (confirmName !== (volume.volumeName || volume.wholeDisk)) return NextResponse.json({ error: "confirmation_mismatch" }, { status: 400 });
  for (const folder of ownFolders()) {
    const own = await macVolumeForPath(folder).catch(() => null);
    if (own?.wholeDisk === volume.wholeDisk) return NextResponse.json({ error: "holds_movviz" }, { status: 400 });
  }

  try {
    const mountPoint = await prepareMacDisk(volume.wholeDisk, newName);
    return NextResponse.json({ ok: true, mountPoint });
  } catch (error) {
    const stderr = String((error as { stderr?: unknown })?.stderr ?? "");
    const code = stderr.match(/ERROR=(\w+)/)?.[1] ?? (error instanceof Error ? error.message : "erase_failed");
    return NextResponse.json({ error: code }, { status: 500 });
  }
}
