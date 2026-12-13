/**
 * Whether this server's library disks compare file names without regard to
 * case: NTFS on Windows, and APFS/HFS+ on macOS in their default format. Two
 * spellings of one path there are the same file — treating them as different
 * would make a file in use look orphaned (duplicate cleanup) or outside the
 * library (imports).
 */
export function pathsCaseInsensitive(platform: NodeJS.Platform = process.platform): boolean {
  return platform === "win32" || platform === "darwin";
}

/**
 * Key for comparing two path strings that may name the same file. macOS disks
 * (HFS+, and APFS for files written by Finder/SMB) can hand back accented
 * names decomposed (NFD: "e" + U+0301) while titles and stored paths are
 * composed (NFC: "é") — equal for the filesystem, different as strings.
 * Only a comparison key: Linux filesystems treat the two forms as different
 * files, so the path itself is never rewritten.
 */
export function pathKey(p: string, platform: NodeJS.Platform = process.platform): string {
  return platform === "darwin" ? p.normalize("NFC") : p;
}

/**
 * macOS writes an AppleDouble companion ("._Film.mkv", a few KB of Finder
 * metadata) next to every file it copies onto exFAT/FAT/SMB volumes: same
 * extension as the video, never a video. Every file selection skips them.
 */
export function isAppleDouble(p: string): boolean {
  return /(?:^|[\\/])\._[^\\/]*$/.test(p);
}
