import fs from "node:fs";
import path from "node:path";
import { TASKS } from "@/lib/scheduler/tasks";
import { updateTaskConfig, type TaskConfig } from "@/lib/scheduler/state";
import { setQualityUpgradesEnabled } from "@/lib/settings/qualityUpgrades";
import { saveReleaseRules } from "@/lib/library/releaseRules";
import { setFfprobeEnabled } from "@/lib/settings/ffprobe";
import { setMarkerSourceMode } from "@/lib/settings/markerSources";
import { setScrubSpritesEnabled } from "@/lib/settings/scrubSprites";
import { setBackgroundSlowedDuringDownload } from "@/lib/jobs/priorities";
import { setAutoSearchMissingEnabled } from "@/lib/settings/automation";
import { setBetaPlayerEnabled, setStreamCacheTtl, setDeepBufferEnabled, setHdrDvToSdrEnabled, setPlaybackDebugEnabled } from "@/lib/settings/betaPlayer";
import { loadUsers } from "@/lib/auth/store";
import { saveUserPrefs } from "@/lib/userPrefs/store";

/**
 * Alignement UNIQUE de toutes les installations sur les réglages de
 * référence (ceux de la prod de l'auteur, relevés le 2026-12-15), à la
 * demande de l'auteur : « juste pour la prochaine mise à jour ». Un marqueur
 * empêche toute nouvelle application : un réglage changé ensuite est gardé
 * aux mises à jour suivantes.
 *
 * Seulement le fonctionnement en arrière-plan. Jamais touchés : affichage,
 * lecture, réglages des profils, qualité et taille (tailles max, profil, codecs, mots
 * bloqués/autorisés), tableau de bord, chemins, comptes, indexeurs, Plex, langue, région,
 * affichage de la bibliothèque.
 */
export const REFERENCE_SETTINGS_MARKER = "reference-settings-2026-12-15.done";

const MIN = 60 * 1000;

/** Tâches désactivées chez la référence (les trois passes de remplacement). */
const DISABLED_TASKS = new Set(["quality-upgrade-check", "search-and-replace-check", "auto-upgrade-all"]);

/** Intervalle différent du défaut du code chez la référence. */
const INTERVAL_OVERRIDES: Record<string, number> = { "plex-watch-sync": 30 * MIN };

/** Plages horaires de la référence (les autres tâches : n'importe quand). */
const WINDOWS: Record<string, { startHour: number; endHour: number }> = {
  "scrub-sprites-library": { startHour: 2, endHour: 7 },
  "plex-marker-sync": { startHour: 4, endHour: 6 },
  "introdb-marker-sync": { startHour: 3, endHour: 6 },
  "plex-full-reconcile": { startHour: 3, endHour: 6 },
  "anime-tvdb-align": { startHour: 3, endHour: 6 },
  "retry-missing-movies": { startHour: 3, endHour: 6 },
};

export function referenceTaskConfig(id: string): TaskConfig {
  return {
    intervalMs: INTERVAL_OVERRIDES[id] ?? null,
    window: WINDOWS[id] ?? null,
    enabled: !DISABLED_TASKS.has(id),
  };
}

function configDir() {
  return process.env.MOVVIZ_CONFIG_DIR ?? process.env.MOVVIZ_DATA_DIR ?? path.join(process.cwd(), ".movviz-data");
}

/** Renvoie true si l'alignement vient d'être appliqué, false s'il l'était déjà. */
export function applyReferenceSettingsOnce(): boolean {
  const dir = configDir();
  const marker = path.join(dir, REFERENCE_SETTINGS_MARKER);
  if (fs.existsSync(marker)) return false;
  fs.mkdirSync(dir, { recursive: true });

  // Tâches planifiées : chaque tâche exactement comme chez la référence.
  for (const task of TASKS) updateTaskConfig(task.id, referenceTaskConfig(task.id));

  // Remplacements automatiques : tout coupé (le profil, les tailles et les
  // codecs ne bougent pas).
  setQualityUpgradesEnabled(false);
  saveReleaseRules({ autoUpgradeEnabled: false, dashboardUpgradeScanEnabled: false });

  // Analyses en arrière-plan.
  setFfprobeEnabled(true);
  setMarkerSourceMode("all");
  setScrubSpritesEnabled(true);
  setBackgroundSlowedDuringDownload(true);
  setAutoSearchMissingEnabled(true);

  fs.writeFileSync(marker, new Date().toISOString());
  return true;
}

export const REFERENCE_PLAYBACK_MARKER = "reference-playback-2026-12-15.done";

/**
 * Second alignement UNIQUE, sur les réglages de lecture de la référence
 * (v1.29.53) : marqueur séparé, car le premier est déjà posé sur les
 * installations passées par la v1.29.52. Le serveur (Réglages → Lecteur) et
 * les réglages de lecture de chaque profil ; ni la langue, ni la région, ni
 * l'affichage ne bougent, ni les sauts automatiques
 * d'intro et de générique (choix laissé à chacun).
 */
export function applyReferencePlaybackOnce(): boolean {
  const dir = configDir();
  const marker = path.join(dir, REFERENCE_PLAYBACK_MARKER);
  if (fs.existsSync(marker)) return false;
  fs.mkdirSync(dir, { recursive: true });

  setBetaPlayerEnabled(true);
  setStreamCacheTtl(300);
  setDeepBufferEnabled(false);
  setHdrDvToSdrEnabled(false);
  setPlaybackDebugEnabled(false);

  for (const user of loadUsers()) {
    saveUserPrefs(user.id, {
      betaPlayerEnabled: true,
      forceAacOnEdge: false,
      preferredAudioLanguage: "auto",
      autoSubtitles: true,
      autoNextEpisode: true,
    });
  }

  fs.writeFileSync(marker, new Date().toISOString());
  return true;
}
