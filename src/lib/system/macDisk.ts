import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";

/**
 * macOS only: what kind of disk a media folder lives on, which external disks
 * are plugged in, and preparing an external disk for Movviz through the root
 * helper that packaging/macos/install.sh installs (packaging/macos/
 * prepare-disk.sh, which re-checks every guard below on its own).
 *
 * A Mac reads NTFS disks (Windows) but cannot write to them, and exFAT/FAT32
 * lack hard links, so the setup wizard offers to prepare such a disk. Never
 * the startup disk, never a disk that already holds Mac volumes (APFS/HFS+:
 * a Time Machine backup, a bootable copy…), never a non-external disk.
 */

/** Installed by packaging/macos/install.sh, root-owned, allowed via sudoers. */
export const PREPARE_DISK_HELPER = "/usr/local/libexec/movviz/prepare-disk";

export type DiskVerdict = "ok" | "readonly" | "limited" | "unknown";

export interface MacVolumeInfo {
  volumeName: string;
  mountPoint: string;
  /** diskutil FilesystemType: apfs, hfs, ntfs, exfat, msdos… */
  filesystem: string;
  /** Human name, e.g. "Windows NT File System (NTFS)". */
  filesystemName: string;
  writable: boolean;
  /** Plugged-in disk (USB, Thunderbolt…), see isExternalDisk. */
  external: boolean;
  /** On the disk macOS started from. */
  startup: boolean;
  /** Physical whole disk holding the volume, e.g. "disk4". */
  wholeDisk: string;
  diskSize: number;
  /** SSD/flash: prepared as APFS. Spinning disk: Mac OS Extended (Journaled). */
  solidState: boolean;
  partitions: { name: string; size: number; content: string }[];
  verdict: DiskVerdict;
  /** An external, non-startup disk this Mac can offer to prepare. */
  canPrepare: boolean;
}

type Plist = Record<string, unknown>;

function run(file: string, args: string[], input?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // Erasing a large disk can take a while: 10 min before giving up.
    const child = execFile(file, args, { timeout: 600_000, maxBuffer: 4 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(Object.assign(error, { stderr: String(stderr) }));
      else resolve(String(stdout));
    });
    if (input !== undefined) child.stdin?.end(input);
  });
}

async function diskutilPlist(args: string[]): Promise<Plist> {
  const xml = await run("/usr/sbin/diskutil", [...args.slice(0, 1), "-plist", ...args.slice(1)]);
  return JSON.parse(await run("/usr/bin/plutil", ["-convert", "json", "-r", "-o", "-", "-"], xml)) as Plist;
}

const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown) => (typeof value === "number" ? value : 0);

/** Pure: how usable a file system is for Movviz on a Mac. */
export function classifyFilesystem(filesystem: string, writable: boolean): DiskVerdict {
  const fs = filesystem.toLowerCase();
  if (fs === "ntfs" || !writable) return "readonly";
  if (fs === "exfat" || fs === "msdos") return "limited";
  if (fs === "apfs" || fs === "hfs") return "ok";
  return "unknown";
}

/**
 * Pure: whether diskutil describes a plugged-in disk. `Internal` alone is not
 * enough: macOS reports many Thunderbolt enclosures as internal, while they
 * are ejectable / « removable media or external device ». The built-in SSD is
 * none of these. (The startup disk is excluded separately, whatever this says.)
 */
export function isExternalDisk(info: Plist): boolean {
  return info.Internal === false || info.Ejectable === true || info.RemovableMediaOrExternalDevice === true || info.RemovableMedia === true;
}

/** Partition types of a disk that already holds Mac volumes. */
const MAC_CONTENT = new Set(["Apple_APFS", "Apple_HFS", "Apple_APFS_Container", "Apple_APFS_ISC", "Apple_APFS_Recovery", "Apple_Boot"]);

/** Pure: only an external, non-startup disk whose file system is the problem,
 *  and that holds no Mac volume, may be offered for preparation. */
export function canOfferPreparation(
  info: { verdict: DiskVerdict; external: boolean; wholeDisk: string; filesystem: string; partitions: { content: string }[] },
  startupWholeDisks: string[],
): boolean {
  if (info.verdict !== "readonly" && info.verdict !== "limited") return false;
  if (!info.external || !/^disk\d+$/.test(info.wholeDisk)) return false;
  if (startupWholeDisks.includes(info.wholeDisk)) return false;
  if (info.partitions.some((p) => MAC_CONTENT.has(p.content))) return false;
  return ["ntfs", "exfat", "msdos"].includes(info.filesystem.toLowerCase());
}

/** Whole disks behind the startup volume (its APFS container and physical store). */
async function startupWholeDisks(): Promise<string[]> {
  const root = await diskutilPlist(["info", "/"]);
  const disks = new Set<string>([str(root.ParentWholeDisk)]);
  for (const store of (root.APFSPhysicalStores as { APFSPhysicalStore?: string }[] | undefined) ?? []) {
    const id = str(store.APFSPhysicalStore).match(/^disk\d+/)?.[0];
    if (id) disks.add(id);
  }
  return [...disks].filter(Boolean);
}

function nearestExisting(target: string): string | null {
  let current = path.resolve(target);
  for (;;) {
    if (fs.existsSync(current)) return current;
    const parent = path.dirname(current);
    // Never fall back to the startup disk for a /Volumes/X that is not mounted.
    if (parent === current || parent === "/Volumes" || parent === "/") return null;
    current = parent;
  }
}

async function describeVolume(existing: string, startup: string[]): Promise<MacVolumeInfo> {
  const info = await diskutilPlist(["info", existing]);
  const wholeDisk = str(info.ParentWholeDisk);
  const filesystem = str(info.FilesystemType);
  const writable = info.WritableVolume === true || info.Writable === true;
  const verdict = classifyFilesystem(filesystem, writable);
  let partitions: MacVolumeInfo["partitions"] = [];
  let diskSize = 0;
  let solidState = false;
  let external = false;
  if (/^disk\d+$/.test(wholeDisk)) {
    const whole = await diskutilPlist(["info", `/dev/${wholeDisk}`]);
    solidState = whole.SolidState === true;
    external = isExternalDisk(whole);
    const list = await diskutilPlist(["list", `/dev/${wholeDisk}`]);
    const disk = ((list.AllDisksAndPartitions as Plist[] | undefined) ?? [])[0] ?? {};
    diskSize = num(disk.Size);
    partitions = ((disk.Partitions as Plist[] | undefined) ?? [])
      .filter((p) => str(p.Content) !== "EFI")
      .map((p) => ({ name: str(p.VolumeName), size: num(p.Size), content: str(p.Content) }));
  }
  const isStartup = startup.includes(wholeDisk);
  return {
    volumeName: str(info.VolumeName), mountPoint: str(info.MountPoint), filesystem, filesystemName: str(info.FilesystemName),
    writable, external: external && !isStartup, startup: isStartup, wholeDisk, diskSize, solidState, partitions, verdict,
    canPrepare: canOfferPreparation({ verdict, external, wholeDisk, filesystem, partitions }, startup),
  };
}

/** Volume and disk behind `target`, or null when not on macOS / not resolvable. */
export async function macVolumeForPath(target: string): Promise<MacVolumeInfo | null> {
  if (process.platform !== "darwin" || !path.isAbsolute(target)) return null;
  const existing = nearestExisting(target);
  if (!existing) return null;
  return describeVolume(existing, await startupWholeDisks());
}

export interface MacExternalDisk {
  wholeDisk: string;
  diskSize: number;
  /** Mounted volumes, each described like a media folder would be. */
  volumes: MacVolumeInfo[];
  /** Plugged in, but macOS mounts nothing from it (ext4, blank, damaged…). */
  unreadable: boolean;
}

/** External disks plugged into this Mac (never the startup disk). */
export async function listMacExternalDisks(): Promise<MacExternalDisk[]> {
  if (process.platform !== "darwin") return [];
  const startup = await startupWholeDisks();
  const list = await diskutilPlist(["list", "physical"]);
  const disks: MacExternalDisk[] = [];
  for (const disk of (list.AllDisksAndPartitions as Plist[] | undefined) ?? []) {
    const wholeDisk = str(disk.DeviceIdentifier);
    if (!/^disk\d+$/.test(wholeDisk) || startup.includes(wholeDisk)) continue;
    if (!isExternalDisk(await diskutilPlist(["info", `/dev/${wholeDisk}`]))) continue;
    const mounts = [str(disk.MountPoint), ...((disk.Partitions as Plist[] | undefined) ?? []).map((p) => str(p.MountPoint))]
      .filter((m) => m.startsWith("/Volumes/"));
    const volumes: MacVolumeInfo[] = [];
    for (const mount of mounts) volumes.push(await describeVolume(mount, startup));
    disks.push({ wholeDisk, diskSize: num(disk.Size), volumes, unreadable: volumes.length === 0 });
  }
  return disks;
}

/** Pure: a name diskutil and the helper both accept. */
export function isValidVolumeName(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9 _-]{0,26}$/.test(name) && !name.endsWith(" ");
}

export function preparationAvailable(): boolean {
  return process.platform === "darwin" && fs.existsSync(PREPARE_DISK_HELPER);
}

/** Erases `wholeDisk` as one volume named `newName` (through the root
 *  helper, which re-checks every guard itself), and returns its mount point. */
export async function prepareMacDisk(wholeDisk: string, newName: string): Promise<string> {
  if (!/^disk\d+$/.test(wholeDisk) || !isValidVolumeName(newName)) throw new Error("invalid_request");
  const out = await run("/usr/bin/sudo", ["-n", PREPARE_DISK_HELPER, wholeDisk, newName]);
  const mount = out.split("\n").map((l) => l.trim()).reverse().find((l) => l.startsWith("MOUNT="))?.slice("MOUNT=".length);
  if (!mount || !fs.existsSync(mount)) throw new Error("not_mounted");
  return mount;
}

/**
 * Whether macOS granted Movviz « Full Disk Access ». Reading the user's own
 * privacy database needs exactly that grant, so a real read answers it; a
 * permission check (access()) would not consult the privacy system.
 */
export function hasFullDiskAccess(): boolean | null {
  if (process.platform !== "darwin") return null;
  try {
    fs.closeSync(fs.openSync(path.join(os.homedir(), "Library", "Application Support", "com.apple.TCC", "TCC.db"), "r"));
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === "EPERM" || code === "EACCES" ? false : null;
  }
}

/** Written at startup on macOS, read by packaging/macos/install.sh. */
export const MAC_PERMISSION_STATUS_FILE = ".macos-permissions.json";

export function writeMacPermissionStatus(configDir: string): void {
  const status = { fullDiskAccess: hasFullDiskAccess(), checkedAt: new Date().toISOString() };
  fs.writeFileSync(path.join(configDir, MAC_PERMISSION_STATUS_FILE), JSON.stringify(status) + "\n");
}
