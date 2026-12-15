import { test } from "node:test";
import assert from "node:assert/strict";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("une nouvelle installation démarre avec le fonctionnement de référence, épisode suivant laissé au choix", async () => {
  const config = await fsp.mkdtemp(path.join(os.tmpdir(), "movviz-fresh-"));
  const previous = process.env.MOVVIZ_CONFIG_DIR;
  process.env.MOVVIZ_CONFIG_DIR = config;
  try {
    const [{ initializeFreshDefaults }, state, rules, qu, ff, ms, prefs, { flushPendingJsonWritesSync }] = await Promise.all([
      import("@/lib/setup/freshDefaults"),
      import("@/lib/scheduler/state"),
      import("@/lib/library/releaseRules"),
      import("@/lib/settings/qualityUpgrades"),
      import("@/lib/settings/ffprobe"),
      import("@/lib/settings/markerSources"),
      import("@/lib/userPrefs/store"),
      import("@/lib/fsJsonCache"),
    ]);
    initializeFreshDefaults("usr_admin");

    assert.equal(qu.isQualityUpgradesEnabled(), false);
    assert.equal(rules.loadReleaseRules().autoUpgradeEnabled, false);
    assert.equal(rules.loadReleaseRules().dashboardUpgradeScanEnabled, false);
    for (const id of ["quality-upgrade-check", "search-and-replace-check", "auto-upgrade-all"]) {
      assert.equal(state.getTaskConfig(id).enabled, false, id);
    }
    assert.equal(ff.isFfprobeEnabled(), true);
    assert.equal(ms.getMarkerSourceMode(), "all");

    // Tout profil, même créé après l'installation : sous-titres auto oui, épisode suivant non.
    for (const id of ["usr_admin", "usr_nouveau"]) {
      const p = prefs.loadUserPrefs(id);
      assert.equal(p.autoSubtitles, true, id);
      assert.notEqual(p.autoNextEpisode, true, id);
    }
    flushPendingJsonWritesSync();
  } finally {
    if (previous === undefined) delete process.env.MOVVIZ_CONFIG_DIR;
    else process.env.MOVVIZ_CONFIG_DIR = previous;
  }
});
