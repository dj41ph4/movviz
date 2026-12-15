import { test } from "node:test";
import assert from "node:assert/strict";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("l'alignement sur les réglages de référence s'applique une seule fois, sans toucher profils, affichage, qualité, taille, mots ni tableau de bord", async () => {
  const config = await fsp.mkdtemp(path.join(os.tmpdir(), "movviz-refsettings-"));
  const previous = process.env.MOVVIZ_CONFIG_DIR;
  process.env.MOVVIZ_CONFIG_DIR = config;
  try {
    // Installation existante réglée à l'opposé de la référence.
    const write = (file: string, data: unknown) => fsp.writeFile(path.join(config, file), JSON.stringify(data));
    await write("users.json", [{ id: "usr_a", username: "a", role: "admin" }, { id: "usr_b", username: "b", role: "user" }]);
    await write("quality-upgrades.json", { enabled: true });
    await write("ffprobe.json", { enabled: false });
    await write("marker-sources.json", { mode: "plex-only" });
    await write("cdn-images.json", { enabled: false, localNetworkPriorityEnabled: true });
    await write("trailer-sources.json", { enabled: false });
    await write("beta-player.json", { hdrDvToSdrEnabled: true });
    await write("user-preferences.json", { usr_b: { locale: "en", watchRegion: "FR", autoSkipIntro: false, autoNextEpisode: false, specialsVisibilityVersion: 1, edgeAudioDefaultVersion: 1 } });
    await write("dashboards.json", { usr_b: { showStats: false } });
    await write("scheduler.json", {
      runs: {},
      migrations: ["reset-intervals-2026-10-12"],
      configs: {
        "auto-upgrade-all": { intervalMs: 60_000, enabled: true },
        "rss-indexer-scan": { intervalMs: 999_000, enabled: false, window: { startHour: 1, endHour: 2 } },
      },
    });

    const [{ applyReferenceSettingsOnce }, state, rules, settings, prefs, { flushPendingJsonWritesSync }] = await Promise.all([
      import("@/lib/setup/referenceSettingsSync"),
      import("@/lib/scheduler/state"),
      import("@/lib/library/releaseRules"),
      Promise.all([
        import("@/lib/settings/qualityUpgrades"), import("@/lib/settings/ffprobe"), import("@/lib/settings/markerSources"),
        import("@/lib/settings/cdnImages"), import("@/lib/settings/trailerSources"), import("@/lib/settings/betaPlayer"),
      ]),
      import("@/lib/userPrefs/store"),
      import("@/lib/fsJsonCache"),
    ]);
    const before = rules.loadReleaseRules();
    rules.saveReleaseRules({ autoUpgradeEnabled: true, blockedWords: ["REMUX"], maxMovieSizeMb: 1234 });

    assert.equal(applyReferenceSettingsOnce(), true);

    // Tâches planifiées.
    assert.deepEqual(state.getTaskConfig("auto-upgrade-all"), { intervalMs: null, window: null, enabled: false });
    assert.deepEqual(state.getTaskConfig("rss-indexer-scan"), { intervalMs: null, window: null, enabled: true });
    assert.deepEqual(state.getTaskConfig("plex-watch-sync"), { intervalMs: 30 * 60_000, window: null, enabled: true });
    assert.deepEqual(state.getTaskConfig("plex-marker-sync").window, { startHour: 4, endHour: 6 });
    assert.equal(state.getTaskConfig("search-and-replace-check").enabled, false);
    assert.equal(state.getTaskConfig("quality-upgrade-check").enabled, false);

    // Remplacements coupés, qualité / taille / mots intacts.
    const [qu, ff, ms, cdn, tr, bp] = settings;
    assert.equal(qu.isQualityUpgradesEnabled(), false);
    const after = rules.loadReleaseRules();
    assert.equal(after.autoUpgradeEnabled, false);
    assert.deepEqual(after.blockedWords, ["REMUX"]);
    assert.equal(after.maxMovieSizeMb, 1234);
    assert.equal(after.defaultQualityProfileId, before.defaultQualityProfileId);

    // Analyses en arrière-plan.
    assert.equal(ff.isFfprobeEnabled(), true);
    assert.equal(ms.getMarkerSourceMode(), "all");

    // Profils, affichage et lecture jamais touchés.
    assert.equal(prefs.loadUserPrefs("usr_b").autoSkipIntro, false);
    assert.equal(cdn.getCdnImagesConfig().enabled, false);
    assert.equal(tr.isEnhancedTrailerSourcesEnabled(), false);
    assert.equal(bp.isHdrDvToSdrEnabled(), true);

    // Tableau de bord jamais touché.
    flushPendingJsonWritesSync();
    assert.deepEqual(JSON.parse(await fsp.readFile(path.join(config, "dashboards.json"), "utf8")), { usr_b: { showStats: false } });

    // Une seule fois : un choix fait ensuite survit à la mise à jour suivante.
    qu.setQualityUpgradesEnabled(true);
    state.updateTaskConfig("auto-upgrade-all", { enabled: true });
    assert.equal(applyReferenceSettingsOnce(), false);
    assert.equal(qu.isQualityUpgradesEnabled(), true);
    assert.equal(state.getTaskConfig("auto-upgrade-all").enabled, true);
    flushPendingJsonWritesSync();
  } finally {
    if (previous === undefined) delete process.env.MOVVIZ_CONFIG_DIR;
    else process.env.MOVVIZ_CONFIG_DIR = previous;
  }
});
