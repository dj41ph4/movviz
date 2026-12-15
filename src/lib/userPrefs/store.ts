import fs from "node:fs";
import path from "node:path";
import { readJsonCached, writeJsonCached } from "@/lib/fsJsonCache";
import { PREFERRED_AUDIO_LANGUAGES, type PreferredAudioLanguage } from "@/lib/userPrefs/languages";
import type { Locale } from "@/i18n/config";

const CONFIG_DIR =
  process.env.MOVVIZ_CONFIG_DIR ??
  process.env.MOVVIZ_DATA_DIR ??
  path.join(process.cwd(), ".movviz-data");
const FILE = path.join(CONFIG_DIR, "user-preferences.json");

export type LibraryViewMode = "large" | "small" | "list";

/**
 * Per-user personalization that used to live in localStorage only —
 * animations, interface language, and library view density all reset
 * to defaults on any new browser or device, since none of them were ever
 * tied to the account itself. Every field is optional: a user who never
 * touched a given setting has no entry for it here at all, and the client
 * falls back to its existing localStorage value (device default) rather than
 * a hardcoded one — this store only ever WINS once the user has actually
 * made a choice, it doesn't invent one. (No theme field: dark is forced,
 * there is no light mode and no theme choice anywhere.)
 */
export interface UserPrefs {
  locale?: Locale;
  libraryViewMode?: LibraryViewMode;
  /** Movviz player is on by default; explicit false opens Plex instead.
   * The persisted key is retained for existing profiles. */
  betaPlayerEnabled?: boolean;
  /** Convert Dolby Digital Plus to AAC on Edge for Windows when explicitly enabled. */
  forceAacOnEdge?: boolean;
  /** Langue audio préférée pour le choix de piste par défaut du lecteur —
   *  distincte de la langue d'interface (`locale`) : un utilisateur peut lire
   *  Movviz en français tout en préférant l'audio anglais, par exemple.
   *  "auto" (ou absente) → le lecteur retombe sur `locale` ; c'est une
   *  valeur stockée explicite (pas juste "champ absent") pour rester dans le
   *  même schéma "merge only known fields" que le reste de ce store — pas de
   *  distinction fragile entre null/undefined/absent à travers la route API. */
  preferredAudioLanguage?: PreferredAudioLanguage;
  /** Sous-titres automatiques du profil — absent/false (défaut) : aucun
   *  sous-titre ne démarre seul. true : quand la piste audio lue n'est pas
   *  dans la langue du profil (`locale`, choisie via les drapeaux), le
   *  lecteur démarre les sous-titres dans cette langue. Stocké côté compte :
   *  le réglage suit l'utilisateur sur toutes les plateformes. */
  autoSubtitles?: boolean;
  /** Enchaînements automatiques du lecteur — tous trois absents/false par
   *  défaut, réglages de compte comme `autoSubtitles` (donc identiques sur le
   *  bureau, Android mobile, Android TV et Samsung).
   *  `autoSkipIntro` : saute seul l'intro (marqueur « intro ») dès qu'elle commence.
   *  `autoSkipCredits` : saute seul le générique de fin ; s'il court jusqu'à la
   *  fin du fichier, passe à l'épisode suivant comme le bouton.
   *  `autoNextEpisode` : à la fin d'un épisode, lance le suivant sans clic. */
  autoSkipIntro?: boolean;
  autoSkipCredits?: boolean;
  autoNextEpisode?: boolean;
  /** Ambient trailer video on movie/series detail pages — absent/true keeps
   *  today's behavior (video plays immediately), false falls back to the
   *  static backdrop image. Independent of the dashboard hero's own
   *  trailerAutoplay (dashboard-layout.json) — two different screens, two
   *  different toggles, same "video vs static image" idea. */
  titlePageVideoEnabled?: boolean;
  /** Desktop season-0 visibility. Android always hides specials. */
  specialEpisodesEnabled?: boolean;
  /** Région TMDb (ISO-3166-1 alpha-2, ex. "BE", "FR") utilisée pour filtrer
   *  les catalogues provider (Netflix/Disney+/Prime) et "où regarder" —
   *  jusqu'ici hardcodée à "FR" partout (audit refonte recommandations,
   *  2026-09), ce qui donnait un catalogue français à un utilisateur belge.
   *  Absente -> repli sur un défaut global (voir resolveWatchRegion dans
   *  metadata/tmdb.ts), jamais déduite de la langue d'interface (fr != FR). */
  watchRegion?: string;
}

const VALID_VIEW_MODES: LibraryViewMode[] = ["large", "small", "list"];
const VALID_LOCALES = ["fr", "en", "it", "nl", "de"] as const;
const ISO_3166_1_ALPHA_2 = /^[A-Z]{2}$/;
/** autoSubtitles : sous-titres dans la langue du profil quand l’audio lu est dans une autre langue — actif pour tout nouveau profil. */
const DEFAULT_PREFS = { betaPlayerEnabled: true, specialEpisodesEnabled: false, forceAacOnEdge: false, autoSubtitles: true } satisfies UserPrefs;

type Store = Record<string, UserPrefs & { specialsVisibilityVersion?: 1; edgeAudioDefaultVersion?: 1 }>;

function read(): Store {
  const data = readJsonCached<Store>(FILE, {});
  let changed = false;
  for (const [id, prefs] of Object.entries(data)) {
    if (!prefs) continue;
    if (prefs.specialsVisibilityVersion !== 1) {
      data[id] = { ...prefs, specialEpisodesEnabled: false, specialsVisibilityVersion: 1 };
      changed = true;
    }
    if (prefs.forceAacOnEdge === true && prefs.edgeAudioDefaultVersion !== 1) {
      data[id] = { ...data[id], forceAacOnEdge: false, edgeAudioDefaultVersion: 1 };
      changed = true;
    }
  }
  // Persist the one-time preference resets while preserving later choices.
  if (changed) write(data);
  return data;
}

function write(data: Store) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  writeJsonCached(FILE, data);
}

/** Keeps only recognized, validly-typed fields — an unknown/stale field from
 *  a future or reverted app version is dropped rather than trusted verbatim. */
function sanitize(prefs: unknown): UserPrefs {
  const p = (prefs ?? {}) as Partial<Record<keyof UserPrefs, unknown>>;
  const clean: UserPrefs = {};
  if (typeof p.locale === "string" && (VALID_LOCALES as readonly string[]).includes(p.locale)) clean.locale = p.locale as Locale;
  if (typeof p.libraryViewMode === "string" && VALID_VIEW_MODES.includes(p.libraryViewMode as LibraryViewMode)) clean.libraryViewMode = p.libraryViewMode as LibraryViewMode;
  if (typeof p.betaPlayerEnabled === "boolean") clean.betaPlayerEnabled = p.betaPlayerEnabled;
  if (typeof p.forceAacOnEdge === "boolean") clean.forceAacOnEdge = p.forceAacOnEdge;
  if (typeof p.preferredAudioLanguage === "string" && (PREFERRED_AUDIO_LANGUAGES as readonly string[]).includes(p.preferredAudioLanguage)) {
    clean.preferredAudioLanguage = p.preferredAudioLanguage as PreferredAudioLanguage;
  }
  if (typeof p.autoSubtitles === "boolean") clean.autoSubtitles = p.autoSubtitles;
  if (typeof p.autoSkipIntro === "boolean") clean.autoSkipIntro = p.autoSkipIntro;
  if (typeof p.autoSkipCredits === "boolean") clean.autoSkipCredits = p.autoSkipCredits;
  if (typeof p.autoNextEpisode === "boolean") clean.autoNextEpisode = p.autoNextEpisode;
  if (typeof p.titlePageVideoEnabled === "boolean") clean.titlePageVideoEnabled = p.titlePageVideoEnabled;
  if (typeof p.specialEpisodesEnabled === "boolean") clean.specialEpisodesEnabled = p.specialEpisodesEnabled;
  if (typeof p.watchRegion === "string" && ISO_3166_1_ALPHA_2.test(p.watchRegion)) clean.watchRegion = p.watchRegion;
  return clean;
}

export function loadUserPrefs(userId: string): UserPrefs {
  const data = read();
  return { ...DEFAULT_PREFS, ...sanitize(data[userId]) };
}

/** Merges — never overwrites fields the caller didn't include, since each
 *  provider (animations, i18n, library view) saves independently and only
 *  knows about its own field. */
export function saveUserPrefs(userId: string, patch: unknown): UserPrefs {
  const cleanPatch = sanitize(patch);
  const data = read();
  data[userId] = { ...(data[userId] ?? {}), ...cleanPatch, specialsVisibilityVersion: 1, edgeAudioDefaultVersion: 1 };
  write(data);
  return { ...DEFAULT_PREFS, ...sanitize(data[userId]) };
}
