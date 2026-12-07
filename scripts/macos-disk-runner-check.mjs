// Run on a real Mac by macos-release-build.yml: diskutil output must parse,
// and the startup disk must never be offered for erasing.
import { macVolumeForPath, hasFullDiskAccess } from "../src/lib/system/macDisk.ts";

const startup = await macVolumeForPath("/");
console.log(JSON.stringify(startup, null, 2), "fullDiskAccess:", hasFullDiskAccess());
if (!startup) throw new Error("no volume info for /");
if (!/^disk\d+$/.test(startup.wholeDisk)) throw new Error(`whole disk not parsed: ${startup.wholeDisk}`);
if (!startup.filesystem) throw new Error("filesystem not parsed");
if (startup.canPrepare) throw new Error("the startup disk must never be preparable");
console.log("macOS disk detection OK");

// The external-disk list must never contain the startup disk.
const { listMacExternalDisks } = await import("../src/lib/system/macDisk.ts");
const external = await listMacExternalDisks();
console.log("external disks:", JSON.stringify(external));
if (external.some((d) => d.wholeDisk === startup.wholeDisk)) throw new Error("startup disk listed as external");
console.log("external disk listing OK");
