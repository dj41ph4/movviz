import { test } from "node:test";
import assert from "node:assert/strict";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("les réglages de lecture de référence s'appliquent une seule fois, langue, région et sauts automatiques gardés", async () => {
  const config = await fsp.mkdtemp(path.join(os.tmpdir(), "movviz-refplayback-"));
  const previous = process.env.MOVVIZ_CONFIG_DIR;
  process.env.MOVVIZ_CONFIG_DIR = config;
  try {
    const write = (file: string, data: unknown) => fsp.writeFile(path.join(config, file), JSON.stringify(data));
    // Installation déjà passée par la v1.29.52 (premier marqueur posé), lecture réglée à l'opposé.
    await write("reference-settings-2026-12-15.done", "x");
    await write("users.json", [{ id: "usr_a", username: "a", role: "admin" }, { id: "usr_b", username: "b", role: "user" }]);
    await write("beta-player.json", { enabled: false, streamCacheTtl: 0, deepBufferEnabled: true, hdrDvToSdrEnabled: true, debug: true, engineTierMigrated: true, unifiedPlayerMigrated: true });
    await write("user-preferences.json", { usr_b: {
      locale: "en", watchRegion: "FR", betaPlayerEnabled: false, preferredAudioLanguage: "en",
      autoSubtitles: false, autoSkipIntro: false, autoSkipCredits: false, autoNextEpisode: false,
      specialsVisibilityVersion: 1, edgeAudioDefaultVersion: 1,
    } });

    const [{ applyReferencePlaybackOnce, applyReferenceSettingsOnce }, player, prefs] = await Promise.all([
      import("@/lib/setup/referenceSettingsSync"),
      import("@/lib/settings/betaPlayer"),
      import("@/lib/userPrefs/store"),
    ]);

    assert.equal(applyReferenceSettingsOnce(), false, "le premier alignement déjà fait ne se rejoue pas");
    assert.equal(applyReferencePlaybackOnce(), true);

    assert.equal(player.isBetaPlayerEnabled(), true);
    assert.equal(player.getStreamCacheTtl(), 300);
    assert.equal(player.isDeepBufferEnabled(), false);
    assert.equal(player.isHdrDvToSdrEnabled(), false);
    assert.equal(player.isPlaybackDebugEnabled(), false);

    for (const id of ["usr_a", "usr_b"]) {
      const p = prefs.loadUserPrefs(id);
      assert.equal(p.betaPlayerEnabled, true);
      assert.equal(p.forceAacOnEdge, false);
      assert.equal(p.preferredAudioLanguage, "auto");
      assert.equal(p.autoSubtitles, true);
      assert.equal(p.autoNextEpisode, true);
    }
    assert.equal(prefs.loadUserPrefs("usr_b").autoSkipIntro, false, "sauts automatiques jamais touchés");
    assert.equal(prefs.loadUserPrefs("usr_b").autoSkipCredits, false);
    assert.equal(prefs.loadUserPrefs("usr_b").locale, "en");
    assert.equal(prefs.loadUserPrefs("usr_b").watchRegion, "FR");

    // Une seule fois : un choix fait ensuite survit.
    prefs.saveUserPrefs("usr_b", { autoNextEpisode: false });
    player.setHdrDvToSdrEnabled(true);
    assert.equal(applyReferencePlaybackOnce(), false);
    assert.equal(prefs.loadUserPrefs("usr_b").autoNextEpisode, false);
    assert.equal(player.isHdrDvToSdrEnabled(), true);
    const { flushPendingJsonWritesSync } = await import("@/lib/fsJsonCache");
    flushPendingJsonWritesSync();
  } finally {
    if (previous === undefined) delete process.env.MOVVIZ_CONFIG_DIR;
    else process.env.MOVVIZ_CONFIG_DIR = previous;
  }
});
