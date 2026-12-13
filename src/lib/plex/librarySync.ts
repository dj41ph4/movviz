import fs from "node:fs";
import { trackJobProgress } from "@/lib/jobs/cancelScope";
import { plexArrivalDate } from "./arrivalDate";
import { loadPlexConfig, savePlexConfig } from "./store";
import { mergeSeasonsOntoCurrent } from "@/lib/library/mergeSeasons";
import { loadSyncState, saveSyncState } from "./syncState";
import { getLibrarySections, getSectionItems, getShowEpisodes, getServerIdentity, refreshSection, batchTmdbIds, setPlexEpisodeOrdering, getRawItemDetail, getEpisodeIdentities } from "./client";
import type { PlexServerConfig, PlexSection, PlexLibraryItem } from "./types";
import {
  getMovieByTmdbId, addMovie, updateMovie, updateMovies, loadMovies,
  getSeriesByTmdbId, addSeries, updateSeries, loadSeries, getSeries,
} from "@/lib/library/store";
import { configuredQualityProfile } from "@/lib/library/defaultQualityProfile";
import type { LibraryFile, LibraryFileVersion, LibraryMovie, LibrarySeries, LibrarySeason, LibraryEpisode } from "@/lib/library/types";
import { episodeStatus, seasonEpisodeStatuses } from "@/lib/library/releaseSchedule";
import { detectFileLanguage } from "@/lib/library/detectLanguage";
import { getMovie as fetchTmdbMovie, getSeries as fetchTmdbSeries, getSeason as fetchTmdbSeason } from "@/lib/metadata/tmdb";
import { BLEACH_TMDB_ID, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";
import { getBleachPlexSnapshot, bleachPlexKeysPatch, type BleachPlexSnapshot } from "./bleachSnapshot";
import { ensureBleachRepaired } from "@/lib/library/bleachRepairService";
import { commonSuffixDepth, splitAtSuffixDepth } from "@/lib/library/pathSuffix";
import { probeMovieInBackground, probeEpisodeInBackground } from "@/lib/playback/engine/probeLibrary";
import { isFfprobeEnabled } from "@/lib/settings/ffprobe";
import { hasCachedMediaDescriptor } from "@/lib/playback/engine/mediaProbeCache";
import { recordSearchLog } from "@/lib/diagnostic/searchLog";
import { learnPathMapping, applyLearnedPathMapping, loadPathMappings, pruneContradictedMappings, type PathMapping } from "./pathMappingStore";
import { yieldToUser, yieldToEventLoop } from "@/lib/priority/userActivity";
import { runBackground } from "@/lib/priority/lane";
import { registerMarkerCandidate } from "./markerSync";
import { loadTrash } from "@/lib/library/trashStore";
import { fixSharedEpisodeFiles, filesImportedElsewhere, physicalSuffixKey } from "@/lib/library/sharedEpisodeFiles";
import path from "node:path";

/**
 * Plex enrichit les médias ; il n'est pas l'autorité de présence locale.
 * Une synchronisation Plex incomplète ou un remplacement de fichier peut
 * supprimer temporairement la clé Plex alors que Movviz connaît toujours le
 * chemin réel. Dans ce cas, le fichier reste lisible et doit rester
 * `available`, quel que soit le volume déclaré par l'engine.
 */
function hasValidLocalFile(file: LibraryFile | null | undefined): boolean {
  const candidate = file?.diskPath ?? file?.path;
  if (!candidate || !path.isAbsolute(candidate)) return false;
  const resolved = path.resolve(candidate);
  try { return fs.statSync(resolved).isFile(); } catch { return false; }
}

// Next.js compiles routes into separate bundles — module-level state would
// exist once per bundle, so two overlapping triggers (manual + scheduled, or
// a double click) would otherwise interleave and both see "not in library
// yet" for the same title, creating duplicates. Anchored on globalThis like
// the timer below.
const gSync = globalThis as typeof globalThis & {
  __movvizPlexSyncInFlight?: boolean;
  __movvizPlexSyncSoonTimer?: ReturnType<typeof setTimeout> | null;
  __movvizPlexSyncStatus?: PlexSyncStatus;
};
const SYNC_SOON_DELAY_MS = 20_000;

/**
 * État d'avancement persistant du sync (globalThis = partagé entre bundles).
 * Le bouton "Synchroniser" lance un run de plusieurs minutes en arrière-plan :
 * sans ça, quitter la page puis revenir réactive le bouton côté client alors
 * que le serveur tourne encore — l'utilisateur clique, reçoit
 * `{alreadyRunning: true}` (0/0) et croit à un blocage. Le panneau Plex
 * interroge cet état toutes les 3s et affiche la progression réelle.
 */
export interface PlexSyncStatus {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  phase: "movies" | "series" | "finishing" | null;
  sectionTitle: string | null;
  moviesProcessed: number;
  seriesProcessed: number;
  moviesAdded: number;
  seriesAdded: number;
}

export function getPlexSyncStatus(): PlexSyncStatus {
  return (
    gSync.__movvizPlexSyncStatus ?? {
      running: false,
      startedAt: null,
      finishedAt: null,
      phase: null,
      sectionTitle: null,
      moviesProcessed: 0,
      seriesProcessed: 0,
      moviesAdded: 0,
      seriesAdded: 0,
    }
  );
}

function setSyncStatus(patch: Partial<PlexSyncStatus>): void {
  gSync.__movvizPlexSyncStatus = { ...getPlexSyncStatus(), ...patch };
}

export function scheduleLibrarySyncSoon(): void {
  if (gSync.__movvizPlexSyncSoonTimer) return;
  gSync.__movvizPlexSyncSoonTimer = setTimeout(() => {
    gSync.__movvizPlexSyncSoonTimer = null;
    void runBackground(() => syncPlexLibrary()).catch(() => { /* best-effort — the 5-minute scheduled sync still covers it */ });
  }, SYNC_SOON_DELAY_MS);
}

/**
 * Match/import a real Plex library into Movviz — an "import existing"
 * root-folder scan: anything already in Movviz's library
 * gets confirmed available (with the real file path/size/resolution Plex
 * reports), and anything Plex has that Movviz doesn't know about gets
 * created directly as available (no search/grab — it's already on disk).
 * Never downgrades an existing "available" entry, so a legitimate fresh grab
 * that Plex hasn't scanned yet is left alone.
 *
 * Incremental by default (a "recently added" poll) — only scans
 * items Plex has touched (added or updated, e.g. a newly aired episode)
 * since the last run, instead of re-walking the whole library every time.
 * Pass `force: true` for a one-off full rescan (e.g. after fixing a bug).
 */
export async function syncPlexLibrary(opts?: { force?: boolean }) {
  const cfg = loadPlexConfig();
  if (!cfg.hostname || !cfg.adminToken) return null;
  if (gSync.__movvizPlexSyncInFlight) return { moviesAdded: 0, moviesMatched: 0, seriesAdded: 0, seriesMatched: 0, alreadyRunning: true as const };
  gSync.__movvizPlexSyncInFlight = true;
  setSyncStatus({
    running: true,
    startedAt: Date.now(),
    finishedAt: null,
    phase: null,
    sectionTitle: null,
    moviesProcessed: 0,
    seriesProcessed: 0,
    moviesAdded: 0,
    seriesAdded: 0,
  });

  try {
    if (!cfg.machineIdentifier) {
      const machineIdentifier = await getServerIdentity(cfg);
      if (machineIdentifier) savePlexConfig({ ...cfg, machineIdentifier });
    }
    return await runSync(cfg, cfg.adminToken, !!opts?.force);
  } finally {
    gSync.__movvizPlexSyncInFlight = false;
    setSyncStatus({ running: false, finishedAt: Date.now(), phase: null, sectionTitle: null });
  }
}

async function runSync(cfg: PlexServerConfig, adminToken: string, force: boolean) {
  const sections = await getLibrarySections(cfg, adminToken);
  const state = loadSyncState();
  const runStartedAt = Math.floor(Date.now() / 1000);
  let moviesAdded = 0, moviesMatched = 0, seriesAdded = 0, seriesMatched = 0;

  const seenMovieTmdbIds = new Set<number>();
  const tickSection = trackJobProgress(sections.filter((s) => s.type === "movie" || s.type === "show").length);
  const moviesSince = force ? undefined : state.moviesLastSyncedAt || undefined;
  for (const section of sections.filter((s) => s.type === "movie")) {
    await yieldToUser("sync Plex films");
    tickSection();
    setSyncStatus({ phase: "movies", sectionTitle: section.title });
    const r = await syncMovieSection(cfg, adminToken, section, moviesSince, seenMovieTmdbIds);
    moviesAdded += r.added;
    moviesMatched += r.matched;
    setSyncStatus({ moviesAdded });
  }

  const seenSeriesTmdbIds = new Set<number>();
  const existingBleach = getSeriesByTmdbId(BLEACH_TMDB_ID);
  if (existingBleach) await ensureBleachRepaired(existingBleach.id);
  const seriesSince = force ? undefined : state.seriesLastSyncedAt || undefined;
  let bleachSnapshot: Promise<BleachPlexSnapshot | null> | undefined;
  const bleachPass = { processed: false, snapshot: () => (bleachSnapshot ??= getBleachPlexSnapshot(cfg, adminToken)) };
  for (const section of sections.filter((s) => s.type === "show")) {
    await yieldToUser("sync Plex séries");
    tickSection();
    setSyncStatus({ phase: "series", sectionTitle: section.title });
    const r = await syncShowSection(cfg, adminToken, section, seriesSince, seenSeriesTmdbIds, bleachPass);
    seriesAdded += r.added;
    seriesMatched += r.matched;
    setSyncStatus({ seriesAdded });
  }

  // Full reconcile: mark items missing if Plex no longer has them
  setSyncStatus({ phase: "finishing", sectionTitle: null });
  if (force) {
    // An unresolved/unmatched show is not proof that Bleach disappeared.
    if (existingBleach && !seenSeriesTmdbIds.has(BLEACH_TMDB_ID)) {
      const snapshot = await bleachPass.snapshot();
      if (!snapshot?.complete) seenSeriesTmdbIds.add(BLEACH_TMDB_ID);
    }
    markMissingFromPlex(seenMovieTmdbIds, seenSeriesTmdbIds);
  }

  // After the main sync pass, backfill plexMediaInfo for any movie that has
  // a plexRatingKey but no media detail yet. The incremental sync only
  // processes recently-changed items, so older movies never get their media
  // info populated until a full reconcile runs.
  await backfillMissingMediaInfo(cfg, adminToken);
  await applyPendingPlexOrdering(cfg, adminToken);
  await fixSharedEpisodeFiles().catch(() => 0);
  void import("@/lib/library/compilationImports").then((m) => m.fixCompilationImports()).catch(() => 0);

  saveSyncState({ moviesLastSyncedAt: runStartedAt, seriesLastSyncedAt: runStartedAt });
  return { moviesAdded, moviesMatched, seriesAdded, seriesMatched };
}

function toLibraryFile(plex: PlexLibraryItem): LibraryFile | null {
  if (!plex.file) return null;
  const raw: LibraryFile = {
    path: plex.file.path,
    quality: plex.file.resolution ?? "",
    resolution: plex.file.resolution,
    videoCodec: plex.videoCodec,
    audioCodec: plex.audioCodec,
    hdr: plex.hdr,
    source: null,
    size: plex.file.size,
    addedAt: plexArrivalDate(plex.addedAt),
  };
  raw.language = detectFileLanguage(raw, plex.mediaDetail);
  return raw;
}

/**
 * Reconciles a tracked file's recorded path against what Plex reports for
 * the SAME library entry — this is what protects a working, Movviz-owned
 * path from being clobbered by Plex's own filesystem view (separate
 * containers, different volume mounts for the same physical media).
 *
 * When the existing path still verifies on disk, Plex's raw report is only
 * ever used to LEARN a prefix mapping (via the shared suffix-match logic
 * repairPaths.ts already uses) — never to overwrite directly. Every write
 * of a translated path, existing or brand-new, is gated on
 * `fs.existsSync(mapped)` first: a wrong or stale mapping must never
 * silently store a path to nothing — the worst acceptable outcome is a
 * false "missing" flag in Réparer les chemins, recoverable by hand.
 */
export function reconcileFilePath(existingPath: string | null | undefined, plexPath: string): string {
  const existingVerified = !!existingPath && fs.existsSync(existingPath);

  if (existingVerified && existingPath !== plexPath) {
    const depth = commonSuffixDepth(existingPath!, plexPath);
    if (depth > 0) {
      const { prefix: movvizPrefix } = splitAtSuffixDepth(existingPath!, depth);
      const { prefix: plexPrefix } = splitAtSuffixDepth(plexPath, depth);
      learnPathMapping(plexPrefix, movvizPrefix);
    }
    pruneContradictedMappings(plexPath, existingPath!);
  }

  if (existingVerified) {
    const mapped = applyLearnedPathMapping(plexPath);
    if (mapped !== existingPath && fs.existsSync(mapped)) return mapped;
    return existingPath!;
  }

  // Fresh Plex-only item (never downloaded by Movviz itself, e.g. a plain
  // library import) — apply any mapping already learned from other titles,
  // but only if the translated path itself verifies; an unverified guess is
  // worse than storing Plex's raw (unmapped) path, today's exact behavior.
  const mapped = applyLearnedPathMapping(plexPath);
  if (mapped !== plexPath && fs.existsSync(mapped)) return mapped;
  return plexPath;
}

/**
 * A Plex sync re-sends `file` for every movie it touches, and the daily full
 * reconcile touches all of them — probing on every one of those launched a
 * wave of ~2 000 ffprobe at once. Only probe when the file really changed,
 * or when this movie has never been probed successfully (fills cache gaps
 * gradually, through the global probe limiter).
 */
function fileNeedsProbe(movieId: string, before: LibraryFile | null | undefined, after: LibraryFile): boolean {
  if ((before?.diskPath ?? before?.path) !== (after.diskPath ?? after.path)) return true;
  if (before?.size !== after.size) return true;
  return !hasCachedMediaDescriptor(movieId);
}

/**
 * `keepAddedAt` : pour un épisode qui avait déjà un fichier, un changement de chemin signalé par Plex (autre version
 * du même épisode, par exemple un fichier « (2) » devenu le premier de la liste) n’est pas un nouvel ajout : la date
 * d’ajout d’origine est conservée, sinon l’épisode remonte à tort dans « Ajouts récents ».
 */
export function toLibraryFileReconciled(plex: PlexLibraryItem, existingFile: LibraryFile | null | undefined, keepAddedAt = false): LibraryFile | null {
  const file = toLibraryFile(plex);
  if (!file) return null;
  file.path = reconcileFilePath(existingFile?.path, file.path);
  if (existingFile) {
    const sameFile = existingFile.size === file.size &&
      isSamePhysicalFileCached(existingFile.path, file.path, 2, loadPathMappings());
    // Plex sometimes re-creates an item for a file that never changed (new
    // ratingKey, new Plex addedAt — Spirale and Teen Titans GO! on
    // 2026-12-13, right after another import in the same folder). A file the
    // disk says was last written before we recorded it is that same file:
    // only a file written since then is a new arrival.
    const keep = sameFile || (keepAddedAt && existingFile.addedAt > 0) ||
      fileUnchangedSince(existingFile.diskPath ?? file.path, existingFile.addedAt);
    file.addedAt = keep
      ? (existingFile.addedAt > 0 ? existingFile.addedAt : file.addedAt)
      : Date.now();
  }
  return file;
}

/** True when the file at `p` was last written at or before `since` (ms). */
export function fileUnchangedSince(p: string | null | undefined, since: number): boolean {
  if (!p || !(since > 0)) return false;
  try {
    return fs.statSync(p).mtimeMs <= since;
  } catch {
    return false;
  }
}

/**
 * Même chemin physique = même film, même avec des mounts différents.
 * Ex: Movviz écrit dans /data/film/X.mkv (mapping de volume1/docker/plex/),
 * Plex reporte /volume1/docker/plex/film/X.mkv ou /movies/X.mkv pour le MÊME
 * fichier. Comparaison en 3 niveaux : égalité normalisée, via les mappings
 * appris (plex-path-mappings.json), puis suffixe parent + filename
 * (commonSuffixDepth >= 2) pour les mounts pas encore appris (fresh install).
 */
function normalizePathForCompare(p: string): string {
  return p.replace(/[\\/]+/g, "/").replace(/\/+$/, "").toLowerCase();
}

function isSamePhysicalFile(a: string | null | undefined, b: string | null | undefined, minDepth = 2): boolean {
  if (!a || !b) return false;
  if (normalizePathForCompare(a) === normalizePathForCompare(b)) return true;
  let mappings: PathMapping[] = [];
  try { mappings = loadPathMappings(); } catch { mappings = []; }
  if (isSamePhysicalFileCached(a, b, minDepth, mappings)) return true;
  return false;
}

/**
 * Variante sans aucun syscall (mappings pré-chargés une fois) pour les
 * boucles de sync : isSamePhysicalFile() ci-dessus charge
 * plex-path-mappings.json (stat disque) à CHAQUE comparaison — dans un scan
 * de toute la bibliothèque par item Plex, ça bloque l'event loop Node et met
 * toutes les routes API en timeout. Ici zéro I/O, mémoire seule.
 */
function applyMappingCached(p: string, mappings: PathMapping[]): string {
  if (mappings.length === 0) return p;
  const sep = p.includes("\\") && !p.includes("/") ? "\\" : "/";
  const normalized = p.replace(/[\\/]/g, sep);
  const lower = normalized.toLowerCase();
  let best: PathMapping | null = null;
  for (const m of mappings) {
    const prefix = m.plexPrefix.replace(/[\\/]/g, sep);
    if (lower.startsWith(prefix.toLowerCase())) {
      if (!best || m.plexPrefix.length > best.plexPrefix.length) best = m;
    }
  }
  if (!best) return p;
  const rest = normalized.slice(best.plexPrefix.replace(/[\\/]/g, sep).length);
  const movvizSep = best.movvizPrefix.includes("\\") && !best.movvizPrefix.includes("/") ? "\\" : "/";
  return best.movvizPrefix + rest.split(sep).join(movvizSep);
}

function isSamePhysicalFileCached(
  a: string | null | undefined,
  b: string | null | undefined,
  minDepth: number,
  mappings: PathMapping[]
): boolean {
  if (!a || !b) return false;
  if (normalizePathForCompare(a) === normalizePathForCompare(b)) return true;
  try {
    const mappedA = applyMappingCached(a, mappings);
    if (normalizePathForCompare(mappedA) === normalizePathForCompare(b)) return true;
    const mappedB = applyMappingCached(b, mappings);
    if (normalizePathForCompare(mappedB) === normalizePathForCompare(a)) return true;
    if (normalizePathForCompare(mappedA) === normalizePathForCompare(mappedB)) return true;
  } catch { /* mapping illisible — on tombe sur le suffixe */ }
  try {
    return commonSuffixDepth(a, b) >= minDepth;
  } catch {
    return false;
  }
}

/**
 * Plex episode for each library episode, keyed "season-episode". A Plex
 * item IS one file, so an episode whose file Plex holds is linked to that
 * item whatever number either side gives it — after a TVDB resync the
 * library may call S2E1 the file Plex still lists as S1E15 (its filename),
 * and the link must follow the file, not the number. An episode whose file
 * Plex doesn't list (a second version, not scanned yet) falls back to the
 * Plex item at its own number, as before — never to one already claimed by
 * another episode's file.
 */
export function matchPlexEpisodesToLibrary<P extends { seasonNumber: number; episodeNumber: number; file?: { path: string } | null }>(
  seasons: LibrarySeason[],
  plexEpisodes: P[],
  mappings: PathMapping[],
): Map<string, P> {
  const byName = new Map<string, P[]>();
  const byNumber = new Map<string, P[]>();
  for (const pe of plexEpisodes) {
    const at = `${pe.seasonNumber}-${pe.episodeNumber}`;
    byNumber.set(at, [...(byNumber.get(at) ?? []), pe]);
    if (!pe.file?.path) continue;
    const name = pe.file.path.split(/[\/]/).pop()!.toLowerCase();
    byName.set(name, [...(byName.get(name) ?? []), pe]);
  }
  const out = new Map<string, P>();
  const claimed = new Set<P>();
  for (const season of seasons) {
    for (const ep of season.episodes) {
      const own = [ep.file?.diskPath, ep.file?.path].filter((p): p is string => !!p);
      if (own.length === 0) continue;
      const name = own[0].split(/[\/]/).pop()!.toLowerCase();
      const hit = (byName.get(name) ?? []).find((pe) => !claimed.has(pe) && own.some((p) => isSamePhysicalFileCached(p, pe.file!.path, 2, mappings)));
      if (hit) { out.set(`${season.seasonNumber}-${ep.episodeNumber}`, hit); claimed.add(hit); }
    }
  }
  // By number only when nothing contradicts it: a Plex item filed in another
  // series' folder (Plex once put the « Dragon Ball GT FAN-CUT » folder under
  // the official GT) is never taken on its number alone. A second version in
  // the series' own folder (VF next to VOSTFR) still is.
  const seriesFolders = new Set<string>();
  for (const season of seasons) for (const ep of season.episodes) {
    const p = ep.file?.path ?? ep.file?.diskPath;
    const folder = p ? seriesFolderOf(p) : null;
    if (folder) seriesFolders.add(folder);
  }
  for (const season of seasons) {
    for (const ep of season.episodes) {
      const key = `${season.seasonNumber}-${ep.episodeNumber}`;
      if (out.has(key)) continue;
      const atNumber = (byNumber.get(key) ?? []).find((pe) => {
        if (claimed.has(pe)) return false;
        if (!pe.file?.path) return true;
        const folder = seriesFolderOf(pe.file.path);
        return seriesFolders.size === 0 || !folder || seriesFolders.has(folder);
      });
      if (atNumber) { out.set(key, atNumber); claimed.add(atNumber); }
    }
  }
  return out;
}

/** « …/<series folder>/<season folder>/<file> » → the series folder, normalized; null for a flat layout. */
function seriesFolderOf(p: string): string | null {
  const parts = p.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts.length >= 4 ? parts[parts.length - 3].normalize("NFC").toLowerCase() : null;
}


/** Retrouve un film déjà connu par son chemin physique (file + versions[]).
 *  Deux passes, zéro syscall : passe 1 en égalité normalisée pure (mémoire
 *  seule, cas courant quand les deux vues sont identiques), passe 2 avec les
 *  mappings chargés UNE fois + suffixe. Un chargement des mappings par
 *  comparaison bloquait l'event loop (stat disque × milliers de candidats) et
 *  mettait toutes les routes API en timeout pendant le sync. */
function findMovieByPhysicalPath(plexPath: string): LibraryMovie | null {
  const movies = loadMovies();
  const norm = normalizePathForCompare(plexPath);
  for (const m of movies) {
    if (m.file?.path && normalizePathForCompare(m.file.path) === norm) return m;
    for (const v of m.versions ?? []) {
      if (v.path && normalizePathForCompare(v.path) === norm) return m;
    }
  }
  let mappings: PathMapping[] = [];
  try { mappings = loadPathMappings(); } catch { mappings = []; }
  for (const m of movies) {
    const candidates = [m.file?.path, ...(m.versions ?? []).map((v) => v.path)];
    for (const c of candidates) {
      if (c && isSamePhysicalFileCached(c, plexPath, 2, mappings)) return m;
    }
  }
  return null;
}

/**
 * Retrouve une série déjà connue par un chemin d'épisode. Profondeur 3
 * (show/season/fichier) : avec des noms génériques type S01E01.mkv, une
 * profondeur 2 (Season 01/S01E01.mkv) collisionnerait entre 2 séries
 * différentes, alors que 3 exige aussi le dossier de la série.
 */
function findSeriesByEpisodePhysicalPath(plexEpPaths: string[]): LibrarySeries | null {
  const incoming = plexEpPaths.filter(Boolean);
  if (incoming.length === 0) return null;
  const incomingNorm = new Set(incoming.map(normalizePathForCompare));
  const allSeries = loadSeries();
  // Passe 1 : égalité normalisée pure, zéro syscall.
  for (const s of allSeries) {
    for (const season of s.seasons) {
      for (const ep of season.episodes) {
        if (ep.file?.path && incomingNorm.has(normalizePathForCompare(ep.file.path))) return s;
      }
    }
  }
  // Passe 2 : mappings (chargés une fois) + suffixe profondeur 3.
  let mappings: PathMapping[] = [];
  try { mappings = loadPathMappings(); } catch { mappings = []; }
  for (const s of allSeries) {
    const existingPaths: string[] = [];
    for (const season of s.seasons) for (const ep of season.episodes) if (ep.file?.path) existingPaths.push(ep.file.path);
    if (existingPaths.length === 0) continue;
    for (const inc of incoming) {
      for (const ex of existingPaths) {
        if (isSamePhysicalFileCached(ex, inc, 3, mappings)) return s;
      }
    }
  }
  return null;
}

/**
 * Merges Plex's `mediaVersions` (LOT6.4 — one entry per `<Media>` Plex
 * reports for this item) into the movie's own `versions[]`, matched by
 * `path` so a version Movviz already knows about keeps its id/history
 * instead of being recreated. A path Plex no longer lists but Movviz still
 * has is KEPT (never deleted) — same caution as the rest of the sync
 * (Plex's incremental response only ever covers recently-changed items,
 * never a full "this is everything" snapshot). Two versions are only ever
 * merged under the SAME tmdbId — this never creates a second library entry.
 */
function stripVersionFields(v: LibraryFileVersion): LibraryFile {
  const { id: _id, versionSource: _versionSource, reason: _reason, primary: _primary, ...file } = v;
  return file;
}

function mergePlexVersions(existing: LibraryMovie, item: PlexLibraryItem): { file: LibraryFile; versions?: LibraryFileVersion[] } | null {
  if (!item.mediaVersions || item.mediaVersions.length === 0) return null;

  const priorByPath = new Map<string, LibraryFileVersion>();
  for (const v of existing.versions ?? []) priorByPath.set(v.path, v);
  if (existing.versions === undefined && existing.file) priorByPath.set(existing.file.path, { ...existing.file, id: "legacy_primary", versionSource: "unknown", reason: "Acquisition initiale", primary: true });

  const versions: LibraryFileVersion[] = item.mediaVersions.map((v, i) => {
    // Look up by the raw Plex path first (matches today's behavior when no
    // mapping has been learned yet), falling back to the mapped path so a
    // version stored translated in a previous run is still recognized.
    const mappedRawPath = applyLearnedPathMapping(v.file.path);
    const prior = priorByPath.get(v.file.path) ?? priorByPath.get(mappedRawPath);
    priorByPath.delete(v.file.path);
    priorByPath.delete(mappedRawPath);
    const resolvedPath = reconcileFilePath(prior?.path, v.file.path);
    const versionLang = prior?.language ?? (i === 0 && item.mediaDetail
      ? detectFileLanguage({
          path: v.file.path,
          quality: v.file.resolution ?? prior?.quality ?? "",
          resolution: v.file.resolution,
          videoCodec: v.videoCodec,
          audioCodec: v.audioCodec,
          hdr: v.hdr,
          source: prior?.source ?? null,
          size: v.file.size,
          addedAt: prior?.addedAt ?? Date.now(),
        } as LibraryFile, item.mediaDetail)
      : undefined);
    return {
      path: resolvedPath,
      quality: v.file.resolution ?? prior?.quality ?? "",
      resolution: v.file.resolution,
      videoCodec: v.videoCodec,
      audioCodec: v.audioCodec,
      hdr: v.hdr,
      source: prior?.source ?? null,
      size: v.file.size,
      addedAt: prior?.addedAt ?? Date.now(),
      language: versionLang,
      id: prior?.id ?? `plex_${item.ratingKey}_${i}`,
      versionSource: "plex",
      reason: prior?.reason ?? (i === 0 ? "Détecté via Plex" : "Version supplémentaire détectée via Plex"),
      primary: i === 0,
    };
  });

  // Anything left in priorByPath is a version Plex's response didn't mention
  // this time around — kept, demoted to non-primary since Plex's index 0 wins.
  for (const leftover of priorByPath.values()) versions.push({ ...leftover, primary: false });

  const primaryEntry = versions.find((v) => v.primary) ?? versions[0];
  return { file: stripVersionFields(primaryEntry), versions };
}

/**
 * Backfills plexMediaInfo for every library movie that has a plexRatingKey
 * but no media detail yet. The incremental sync only processes recently-
 * changed Plex items, so older movies never get their stream/chapter/container
 * data populated until a full reconcile runs. This fills the gap cheaply by
 * batching ratingKeys through the existing metadata endpoint.
 */
async function backfillMissingMediaInfo(cfg: PlexServerConfig, token: string) {
  const { getMovieByTmdbId, loadMovies, updateMovies } = await import("@/lib/library/store");
  const missing = loadMovies().filter((m) => m.plexRatingKey && !m.plexMediaInfo);
  if (missing.length === 0) return;
  const keys = missing.map((m) => m.plexRatingKey!).filter(Boolean);
  const unique = [...new Set(keys)];
  const infos = await batchTmdbIds(cfg, token, unique);
  const patches = new Map<string, Partial<LibraryMovie>>();
  for (const movie of missing) {
    if (!movie.plexRatingKey) continue;
    const info = infos.get(movie.plexRatingKey);
    if (info?.mediaDetail) {
      const patch: Partial<LibraryMovie> & { file?: Partial<LibraryFile> } = { plexMediaInfo: info.mediaDetail };
      if (movie.file) {
        const lang = detectFileLanguage(movie.file, info.mediaDetail);
        // Plex complète seulement : une langue déjà lue dans le fichier n'est pas écrasée.
        if (lang && (!movie.file.language || !isFfprobeEnabled())) patch.file = { ...movie.file, language: lang };
      }
      patches.set(movie.id, patch as Partial<LibraryMovie>);
    }
  }
  if (patches.size > 0) {
    updateMovies(patches);
  }
}

/**
 * La réconciliation complète recopiait à chaque passage les infos fichier et
 * média renvoyées par Plex, même identiques : toute la bibliothèque comptait
 * comme « mise à jour » (notification « 2351 film(s) mis à jour » chaque jour)
 * et chaque film réécrivait le fichier de la bibliothèque, ce qui figeait le
 * serveur ~60 s. On retire du patch les champs dont la valeur ne change pas.
 */
export function dropUnchangedFields<T extends object>(current: T, patch: Partial<T>): Partial<T> {
  for (const key of Object.keys(patch) as (keyof T)[]) {
    if (sameValue(current[key], patch[key])) delete patch[key];
  }
  return patch;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    return a.length === bb.length && a.every((v, i) => sameValue(v, bb[i]));
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  // undefined et absent sont équivalents (une réécriture JSON les confond).
  const keys = new Set([...Object.keys(ao), ...Object.keys(bo)]);
  for (const k of keys) if (!sameValue(ao[k], bo[k])) return false;
  return true;
}

async function syncMovieSection(cfg: PlexServerConfig, token: string, section: PlexSection, since: number | undefined, seenTmdbIds: Set<number>) {
  const items = await getSectionItems(cfg, section.key, token, { sinceUnixSeconds: since });
  let added = 0, matched = 0;

  for (const item of items) {
    // Priorité absolue au clic/navigation : un sync Plex en cours (des
    // centaines d'items, chaque item = fetch Plex/TMDb séquentiel) cède la
    // main dès que l'utilisateur interagit, puis reprend 4 s après.
    await yieldToUser("sync Plex films");
    await yieldToEventLoop();
    setSyncStatus({ moviesProcessed: getPlexSyncStatus().moviesProcessed + 1 });
    if (item.tmdbId == null) continue;
    seenTmdbIds.add(item.tmdbId);
    // Signal markers : ce ratingKey existe chez Plex avec cet updatedAt —
    // le moteur markerSync décide seul (new/updated/rien) au prochain
    // passage quotidien. Gratuit : profite de cette synchro existante.
    registerMarkerCandidate(item.ratingKey, item.updatedAt);
    const existing = getMovieByTmdbId(item.tmdbId);
    const file = toLibraryFileReconciled(item, existing?.file);

    if (existing) {
      const patch: Partial<LibraryMovie> = {};
      if (existing.status !== "available") patch.status = "available";
      const merged = mergePlexVersions(existing, item);
      if (merged) {
        patch.file = merged.file;
        patch.versions = merged.versions;
      } else if (file) {
        patch.file = file;
      }
      if (!existing.plexRatingKey) patch.plexRatingKey = item.ratingKey;
      if (item.mediaDetail) patch.plexMediaInfo = item.mediaDetail;
      dropUnchangedFields(existing, patch);
      if (Object.keys(patch).length > 0) {
        updateMovie(existing.id, patch);
        matched++;
        // TODO_POST_MOTEUR_LECTURE.md item 1 — only when the file itself
        // actually changed, not on every metadata-only touch of this movie.
        if (patch.file && fileNeedsProbe(existing.id, existing.file, patch.file)) probeMovieInBackground(existing.id, patch.file.diskPath ?? patch.file.path);
      }
      continue;
    }

    // Même chemin physique = même film → on fusionne au lieu de créer un
    // doublon. Couvre : 2 sections Plex sur le même dossier
    // (/volume1/docker/plex/),
    // 2 agents Plex qui résolvent 2 tmdbId différents pour le même fichier,
    // et mounts différents (Movviz /data/film/... vs Plex /volume1/docker/plex/film/...).
    // On garde l'entrée existante (historique utilisateur) et on ne change
    // jamais son tmdbId — on ne fait que confirmer le fichier dispo.
    if (file?.path) {
      const byPath = findMovieByPhysicalPath(file.path);
      if (byPath) {
        const patch: Partial<LibraryMovie> = {};
        if (byPath.status !== "available") patch.status = "available";
        const merged = mergePlexVersions(byPath, item);
        if (merged) {
          patch.file = merged.file;
          patch.versions = merged.versions;
        } else {
          patch.file = file;
        }
        if (!byPath.plexRatingKey) patch.plexRatingKey = item.ratingKey;
        if (item.mediaDetail) patch.plexMediaInfo = item.mediaDetail;
        dropUnchangedFields(byPath, patch);
        if (Object.keys(patch).length === 0) continue;
        updateMovie(byPath.id, patch);
        matched++;
        if (patch.file && fileNeedsProbe(byPath.id, byPath.file, patch.file)) probeMovieInBackground(byPath.id, patch.file.diskPath ?? patch.file.path);
        continue;
      }
    }

    const meta = await fetchTmdbMovie(item.tmdbId);
    if (!meta) continue;

    // Re-vérifie après le fetch TMDb (fenêtre de plusieurs secondes pendant
    // laquelle un 2e run concurrent — double-clic, scheduler 5 min — a pu
    // insérer le même film) : si le film est apparu entre-temps, on fusionne
    // au lieu d'ajouter un 2e mv_xxx vers le même endroit.
    const rechecked = getMovieByTmdbId(item.tmdbId) ?? (file?.path ? findMovieByPhysicalPath(file.path) : null);
    if (rechecked) {
      const patch: Partial<LibraryMovie> = {};
      if (rechecked.status !== "available") patch.status = "available";
      const merged = mergePlexVersions(rechecked, item);
      if (merged) {
        patch.file = merged.file;
        patch.versions = merged.versions;
      } else if (file) {
        patch.file = file;
      }
      if (!rechecked.plexRatingKey) patch.plexRatingKey = item.ratingKey;
      if (item.mediaDetail) patch.plexMediaInfo = item.mediaDetail;
      if (Object.keys(patch).length > 0) {
        updateMovie(rechecked.id, patch);
        if (patch.file && fileNeedsProbe(rechecked.id, rechecked.file, patch.file)) probeMovieInBackground(rechecked.id, patch.file.diskPath ?? patch.file.path);
      }
      matched++;
      continue;
    }

    // Brand-new movie with several Plex Media entries already at add time —
    // no prior version history to preserve, just build versions[] directly.
    const initialVersions: LibraryFileVersion[] | undefined = item.mediaVersions?.length
      ? item.mediaVersions.map((v, i) => {
          const base = {
            path: reconcileFilePath(null, v.file.path),
            quality: v.file.resolution ?? "",
            resolution: v.file.resolution,
            videoCodec: v.videoCodec,
            audioCodec: v.audioCodec,
            hdr: v.hdr,
            source: null,
            size: v.file.size,
            addedAt: Date.now(),
            language: undefined as string | null | undefined,
            id: `plex_${item.ratingKey}_${i}`,
            versionSource: "plex" as const,
            reason: i === 0 ? "Détecté via Plex" : "Version supplémentaire détectée via Plex",
            primary: i === 0,
          };
          if (i === 0 && item.mediaDetail) {
            base.language = detectFileLanguage(base as LibraryFile, item.mediaDetail);
          }
          return base as LibraryFileVersion;
        })
      : undefined;

    const movie: LibraryMovie = {
      id: `mv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      tmdbId: meta.tmdbId,
      imdbId: meta.imdbId,
      title: meta.title,
      year: meta.year,
      releaseDate: meta.releaseDate,
      vfReleaseDate: meta.vfReleaseDate,
      overview: meta.overview,
      posterPath: meta.posterPath,
      backdropPath: meta.backdropPath,
      rating: meta.rating,
      runtime: meta.runtime,
      genres: meta.genres,
      monitored: true,
      qualityProfileId: configuredQualityProfile().id,
      status: "available",
      file: initialVersions ? stripVersionFields(initialVersions[0]) : file,
      versions: initialVersions,
      activeInfoHash: null,
      addedAt: Date.now(),
      plexRatingKey: item.ratingKey,
      plexMediaInfo: item.mediaDetail ?? null,
      tmdbCollectionId: meta.collectionId,
      originalTitle: meta.originalTitle,
    };
    addMovie(movie);
    added++;
    // TODO_POST_MOTEUR_LECTURE.md item 1
    probeMovieInBackground(movie.id, movie.file?.diskPath ?? movie.file?.path);
  }

  return { added, matched };
}

async function syncShowSection(cfg: PlexServerConfig, token: string, section: PlexSection, since: number | undefined, seenTmdbIds: Set<number>, bleachPass: { processed: boolean; snapshot: () => Promise<BleachPlexSnapshot | null> }) {
  const shows = await getSectionItems(cfg, section.key, token, { sinceUnixSeconds: since });
  const removedEpisodeKeys = new Set(loadTrash().filter((item) => item.type === "episode").map((item) => `${item.seriesTmdbId}:${item.seasonNumber}:${item.episodeNumber}`));
  let added = 0, matched = 0;

  for (const show of shows) {
    // Priorité absolue au clic/navigation — même règle que les films.
    await yieldToUser("sync Plex séries");
    await yieldToEventLoop();
    setSyncStatus({ seriesProcessed: getPlexSyncStatus().seriesProcessed + 1 });
    if (show.tmdbId == null) continue;
    const isRemoved = (season: number, episode: number) => removedEpisodeKeys.has(`${show.tmdbId}:${season}:${episode}`);
    seenTmdbIds.add(show.tmdbId);
    if (show.tmdbId === BLEACH_TMDB_ID && bleachPass.processed) continue;
    if (show.tmdbId === BLEACH_TMDB_ID) bleachPass.processed = true;
    const bleach = show.tmdbId === BLEACH_TMDB_ID ? await bleachPass.snapshot() : null;
    const normalized = show.tmdbId === BLEACH_TMDB_ID ? bleach?.items : await getShowEpisodes(cfg, show.ratingKey, token);
    if (!normalized) continue;
    const episodes = normalized;
    // Signal markers pour CHAQUE épisode présent chez Plex (même boucle
    // unique : couvre les séries nouvelles ET existantes en un seul endroit).
    for (const pe of episodes) {
      if (pe.ratingKey) registerMarkerCandidate(pe.ratingKey, pe.updatedAt);
    }
    const existing = getSeriesByTmdbId(show.tmdbId);
    if (existing && needsBleachRepair(existing)) continue;

    if (!existing) {
      // Même chemin d'épisode = même série → on fusionne au lieu de créer un
      // doublon. Couvre 2 sections show sur le même dossier et mounts
      // différents (Movviz /data/... vs Plex /volume1/docker/plex/... : comparaison par
      // suffixe show/season/fichier, pas égalité stricte).
      const plexEpPaths = episodes.map((pe) => pe.file?.path).filter((p): p is string => !!p);
      const byPath = findSeriesByEpisodePhysicalPath(plexEpPaths);
      if (byPath) {
        const newSeasons = byPath.seasons.map((season) => ({
          ...season,
          episodes: season.episodes.map((ep) => {
            const plexEp = isRemoved(season.seasonNumber, ep.episodeNumber) ? undefined : episodes.find((pe) => pe.seasonNumber === season.seasonNumber && pe.episodeNumber === ep.episodeNumber);
            if (plexEp && ep.status !== "available") {
              return { ...ep, status: "available" as const, file: toLibraryFileReconciled(plexEp, ep.file, true) ?? ep.file, plexRatingKey: plexEp.ratingKey };
            }
            return ep;
          }),
        }));
        updateSeries(byPath.id, { seasons: newSeasons, plexRatingKey: byPath.plexRatingKey ?? show.ratingKey, ...bleachPlexKeysPatch(byPath, bleach) });
        matched++;
        continue;
      }
      let meta = await fetchTmdbSeries(show.tmdbId);
      if (!meta) continue;
      // Correctif Yellowstone : Plex TVDB 85527 → TMDb 19355 docu 2009, alors que la vraie série est 73586 2018 (même titre, pas docu). Si le TMDb résolu est un docu peu voté et qu'il existe un homonyme série non-docu très populaire, on préfère le non-docu.
      if (meta.genres.includes("Documentaire") && show.title.toLowerCase().includes("yellowstone")) {
        const alt = await fetchTmdbSeries(73586);
        if (alt && !alt.genres.includes("Documentaire")) meta = alt;
      }
      const seasons: LibrarySeason[] = [];
      for (const s of meta.seasons) {
        // Same opt-in-by-default rule as every other series-creation path —
        // specials (season 0) start unmonitored, regular seasons unaffected.
        const monitoredByDefault = s.seasonNumber !== 0;
        const detail = await fetchTmdbSeason(show.tmdbId, s.seasonNumber);
        const seasonStatuses = seasonEpisodeStatuses(detail?.episodes ?? []);
        const eps: LibraryEpisode[] = (detail?.episodes ?? []).map((e) => {
          const plexEp = isRemoved(e.seasonNumber, e.episodeNumber) ? undefined : episodes.find((pe) => pe.seasonNumber === e.seasonNumber && pe.episodeNumber === e.episodeNumber);
          return {
            seasonNumber: e.seasonNumber,
            episodeNumber: e.episodeNumber,
            title: e.title,
            airDate: e.airDate,
            monitored: monitoredByDefault,
            status: plexEp ? "available" : (seasonStatuses.get(e.episodeNumber) ?? episodeStatus(e.airDate, e.title)),
            file: plexEp ? toLibraryFileReconciled(plexEp, null) : null,
            activeInfoHash: null,
            plexRatingKey: plexEp?.ratingKey ?? null,
          };
        });
        seasons.push({ seasonNumber: s.seasonNumber, name: s.name, monitored: monitoredByDefault, episodes: eps });
      }
      // Re-vérifie après les fetch TMDb (un 2e run a pu insérer la même série
      // pendant les await) : pas de 2e sr_xxx vers les mêmes fichiers.
      const recheckedSeries =
        getSeriesByTmdbId(show.tmdbId) ??
        findSeriesByEpisodePhysicalPath(episodes.map((pe) => pe.file?.path).filter((p): p is string => !!p));
      if (recheckedSeries) { matched++; continue; }
      const newSeriesId = `sr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      addSeries({
        id: newSeriesId,
        tmdbId: meta.tmdbId,
        ...(meta.tmdbId === BLEACH_TMDB_ID ? { episodeOrder: "tvdb" as const } : {}),
        ...(meta.tmdbId === BLEACH_TMDB_ID ? { tvdbId: meta.tvdbId, isAnime: true } : {}),
        imdbId: meta.imdbId,
        title: meta.title,
        year: meta.year,
        releaseDate: meta.releaseDate,
        overview: meta.overview,
        posterPath: meta.posterPath,
        backdropPath: meta.backdropPath,
        rating: meta.rating,
        genres: meta.genres,
        tvStatus: meta.status,
        monitored: true,
        qualityProfileId: configuredQualityProfile().id,
        seasons,
        addedAt: Date.now(),
        plexRatingKey: show.ratingKey,
        originalTitle: meta.originalTitle,
        ...bleachPlexKeysPatch(null, bleach),
      });
      added++;
      // TODO_POST_MOTEUR_LECTURE.md item 1 (série) — même contrat que
      // probeMovieInBackground : fire-and-forget, sans latence ajoutée au sync.
      for (const s of seasons) {
        for (const ep of s.episodes) {
          if (ep.file) probeEpisodeInBackground(newSeriesId, s.seasonNumber, ep.episodeNumber, ep.file.diskPath ?? ep.file.path);
        }
      }
      continue;
    }

    // Bleach keeps its own normalized coordinates; every other show is
    // linked by file first (see matchPlexEpisodesToLibrary).
    // Plex can take a folder for another show (« Dragon Ball GT FAN-CUT » read
    // as the official Dragon Ball GT): a file Movviz imported into another
    // series is never linked here, whatever show Plex files it under.
    const elsewhere = bleach ? null : filesImportedElsewhere(loadSeries(), existing.id);
    const ownEpisodes = elsewhere && elsewhere.size > 0 ? episodes.filter((pe) => !pe.file?.path || !elsewhere.has(physicalSuffixKey(pe.file.path))) : episodes;
    const linked = bleach ? null : matchPlexEpisodesToLibrary(existing.seasons, ownEpisodes, loadPathMappings());
    const plexFor = (seasonNumber: number, episodeNumber: number) => linked
      ? linked.get(`${seasonNumber}-${episodeNumber}`)
      : episodes.find((pe) => pe.seasonNumber === seasonNumber && pe.episodeNumber === episodeNumber);
    let changed = false;
    if (!existing.plexRatingKey) changed = true;
    const plexKeys = bleachPlexKeysPatch(existing, bleach);
    if (plexKeys.bleachPlexKeys && (JSON.stringify(plexKeys.bleachPlexKeys) !== JSON.stringify(existing.bleachPlexKeys) || plexKeys.plexRatingKey !== existing.plexRatingKey)) changed = true;

    // First pass: detect changes without deep-cloning the whole episode tree.
    // Also flag episodes whose language hasn't been set yet.
    let needsLanguageBackfill = false;
    if (!changed) {
      for (const season of existing.seasons) {
        for (const ep of season.episodes) {
          // Plex still numbers the unchanged physical files E01..E10. The
          // verified 2:1 Movviz association must not be overwritten by Plex's
          // different catalog coordinate (its E02 points at physical file 2).
          if (ep.combinedFile && hasValidLocalFile(ep.file)) continue;
          const plexEp = isRemoved(season.seasonNumber, ep.episodeNumber) ? undefined : plexFor(season.seasonNumber, ep.episodeNumber);
          if (plexEp) {
            if (ep.status !== "available" || !ep.plexRatingKey) { changed = true; break; }
            // In-memory test first: hasValidLocalFile is a blocking disk stat, and it ran for every
            // episode of every show Plex reported — seconds of frozen server per show on a busy NAS.
            if (ep.playbackSource !== "movviz" && ep.file && hasValidLocalFile(ep.file)) { changed = true; break; }
            if (ep.file && ep.file.language === undefined) needsLanguageBackfill = true;
          } else {
            if (bleach && !bleach.complete) continue;
            if (ep.status === "available" || ep.file || ep.plexRatingKey) { changed = true; break; }
          }
        }
        if (changed) break;
      }
    }

    if (changed || needsLanguageBackfill) {
      const probedEpisodes: { season: number; episode: number; path: string }[] = [];
      // An episode this Plex show does not list is only detached when Plex
      // no longer knows the item at all. One series can sit in Plex as two
      // shows (a second one created for freshly renamed or re-downloaded
      // files): syncing the small one used to wipe the file of every episode
      // it didn't hold — Naruto Shippuden went from 482 linked files to 18 on
      // 2026-11-16, its episodes turning « missing » and searchable again.
      const stillInPlex = await plexItemsStillKnown(cfg, token, existing.seasons.flatMap((season) => season.episodes
        .filter((ep) => !(ep.combinedFile && hasValidLocalFile(ep.file)) && ep.plexRatingKey && (ep.status === "available" || ep.file)
          && (isRemoved(season.seasonNumber, ep.episodeNumber) ? false : !plexFor(season.seasonNumber, ep.episodeNumber)))
        .map((ep) => ep.plexRatingKey!)));
      let keptFromOtherShow = 0;
      const newSeasons = existing.seasons.map((season) => {
        const seasonStatuses = seasonEpisodeStatuses(season.episodes);
        return {
          ...season,
          episodes: season.episodes.map((ep) => {
          if (ep.combinedFile && hasValidLocalFile(ep.file)) return ep;
          const plexEp = isRemoved(season.seasonNumber, ep.episodeNumber) ? undefined : plexFor(season.seasonNumber, ep.episodeNumber);
          if (plexEp) {
            if (ep.status !== "available" || !ep.plexRatingKey || (ep.file && ep.file.language === undefined)) {
              const nextFile = toLibraryFileReconciled(plexEp, ep.file, true) ?? ep.file;
              const localPlayable = hasValidLocalFile(nextFile);
              // Only worth a fresh probe when the file actually changed (new
              // path, first time it exists) — same "only on real file change,
              // not metadata-only touch" rule as the movie sync path above.
              if (nextFile && nextFile.path !== ep.file?.path) {
                probedEpisodes.push({ season: season.seasonNumber, episode: ep.episodeNumber, path: nextFile.diskPath ?? nextFile.path });
              }
              return {
                ...ep,
                status: "available" as const,
                file: nextFile,
                playbackSource: localPlayable ? "movviz" as const : "plex" as const,
                plexRatingKey: plexEp.ratingKey,
              };
            }
            if (ep.playbackSource !== "movviz" && ep.file && hasValidLocalFile(ep.file)) {
              return { ...ep, playbackSource: "movviz" as const };
            }
            return ep;
          }
          if (bleach && !bleach.complete) return ep;
          if (ep.status === "available" || ep.file || ep.plexRatingKey) {
            if (ep.plexRatingKey && stillInPlex.has(ep.plexRatingKey)) { keptFromOtherShow++; return ep; }
            if (hasValidLocalFile(ep.file)) {
              return {
                ...ep,
                status: "available" as const,
                playbackSource: "movviz" as const,
                plexRatingKey: null,
                plexLinkStatus: "failed" as const,
                lastPlexSyncAt: Date.now(),
                lastLocalValidationAt: Date.now(),
              };
            }
            return { ...ep, status: seasonStatuses.get(ep.episodeNumber) ?? episodeStatus(ep.airDate, ep.title), file: null, activeInfoHash: null, plexRatingKey: null };
          }
          return ep;
        }),
        };
      });
      if (keptFromOtherShow > 0) {
        recordSearchLog("info", "plex.sync_kept", `${existing.title} : ${keptFromOtherShow} épisode(s) absents de la fiche Plex « ${show.title} » (clé ${show.ratingKey}) mais toujours connus de Plex — liens conservés`);
      }
      // La série a été lue avant les appels à Plex : on n'applique que nos changements sur la version actuelle.
      const current = getSeries(existing.id);
      updateSeries(existing.id, { seasons: current ? mergeSeasonsOntoCurrent(existing.seasons, newSeasons, current.seasons) : newSeasons, plexRatingKey: existing.plexRatingKey ?? show.ratingKey, ...bleachPlexKeysPatch(existing, bleach) });
      matched++;
      for (const pe of probedEpisodes) probeEpisodeInBackground(existing.id, pe.season, pe.episode, pe.path);
    }
  }

  return { added, matched };
}

/**
 * Vérification chirurgicale appelée par une fiche série quand un épisode est
 * ambigu. On valide d'abord les chemins que Movviz connaît déjà, puis on ne
 * consulte Plex que pour cette série (et, si fourni, cette saison/épisode).
 * Aucun autre titre n'est parcouru et aucune recherche torrent n'est lancée.
 */
/**
 * A TVDB resync records the episode order Plex should use (plexOrderPending)
 * instead of calling Plex itself — Plex is optional and may be offline then.
 * Each sync that reaches the server applies what is still pending; an
 * unreachable server or a write that didn't stick stays pending for the next one.
 */
const ORDERING_PER_SYNC = 20;
/** When each series was last tried (memory only): the ones waiting longest go first. */
const orderingAttempts: Map<string, number> = ((globalThis as { __movvizPlexOrderAttempts?: Map<string, number> }).__movvizPlexOrderAttempts ??= new Map());

/**
 * Among these Plex item keys, the ones Plex still has (asked in batches).
 * Plex unreachable → every key counts as known: nothing is detached on the
 * strength of an answer that never came.
 */
export async function plexItemsStillKnown(cfg: PlexServerConfig, token: string, ratingKeys: string[]): Promise<Set<string>> {
  const keys = [...new Set(ratingKeys)];
  if (keys.length === 0) return new Set();
  try {
    const known = await getEpisodeIdentities(cfg, token, keys);
    // Not one of them answered: a failed call, not hundreds of deletions at once.
    if (known.size === 0 && keys.length > 3) {
      const probe = await getRawItemDetail(cfg, keys[0], token);
      if (!probe && !(await getServerIdentity(cfg))) return new Set(keys);
    }
    return new Set(known.keys());
  } catch {
    return new Set(keys);
  }
}

/** The show a series' episodes belong to in Plex today (null: none of them is known to Plex). */
async function currentPlexShowKey(cfg: PlexServerConfig, token: string, series: LibrarySeries): Promise<string | null> {
  const episodeKeys = [...new Set(series.seasons.flatMap((s) => s.episodes.map((e) => e.plexRatingKey)).filter((k): k is string => !!k))];
  // A few are enough: they all point to the same show, and a dead one just means "try the next".
  for (const key of episodeKeys.slice(0, 5)) {
    const item = await getRawItemDetail(cfg, key, token);
    const show = item?.grandparentRatingKey;
    if (show) return String(show);
  }
  return null;
}

const orderingReasons: Map<string, string> = ((globalThis as { __movvizPlexOrderReasons?: Map<string, string> }).__movvizPlexOrderReasons ??= new Map());

export async function applyPendingPlexOrdering(cfg: PlexServerConfig, token: string, limit = ORDERING_PER_SYNC): Promise<number> {
  // Longest-waiting first: taking the same first 20 every time let 20 shows
  // Plex kept refusing block every other one forever (78 stuck on 2026-11-15).
  const pending = loadSeries()
    .filter((s) => s.plexOrderPending && s.plexRatingKey && s.tmdbId !== BLEACH_TMDB_ID)
    .sort((a, b) => (orderingAttempts.get(a.id) ?? 0) - (orderingAttempts.get(b.id) ?? 0))
    .slice(0, limit);
  let applied = 0;
  for (const series of pending) {
    await yieldToUser("ordre des épisodes Plex");
    orderingAttempts.set(series.id, Date.now());
    let reason = "";
    const wanted = series.plexOrderPending!;
    let result = await setPlexEpisodeOrdering(cfg, series.plexRatingKey!, token, wanted, (r) => { reason = r; });
    // Plex re-creates a show under a new key when its files are renamed, and
    // nothing ever refreshed the key stored here (28 shows answered 404 on
    // 2026-11-16). Its episodes are still linked file by file: any of them
    // names the show it belongs to now.
    if (result === "gone") {
      const showKey = await currentPlexShowKey(cfg, token, series);
      if (showKey && showKey !== series.plexRatingKey) {
        updateSeries(series.id, { plexRatingKey: showKey });
        console.log(`[plexOrdering] ${series.title} : clé Plex ${series.plexRatingKey} → ${showKey}`);
        reason = "";
        result = await setPlexEpisodeOrdering(cfg, showKey, token, wanted, (r) => { reason = r; });
      }
    }
    // Every outcome that isn't a plain success is written where it can be
    // read (Diagnostic → journal), with Plex's own reason.
    // (Once per series and per reason — not at every 5-minute sync.)
    if (result !== "applied" && result !== "already" && orderingReasons.get(series.id) !== reason) {
      orderingReasons.set(series.id, reason);
      recordSearchLog("info", "plex.ordering", `${series.title} : ordre ${wanted} non appliqué dans Plex — ${reason || "raison inconnue"}`);
    }
    // Plex no longer has the show under this key: the order stays wanted and
    // is applied once a Plex sync has linked the show again.
    if (result === null || result === "gone") continue;
    console.log(`[plexOrdering] ${series.title} : ordre ${wanted} → ${result}`);
    if (result === "applied") applied++;
    updateSeries(series.id, { plexOrderPending: undefined });
    orderingAttempts.delete(series.id);
  }
  return applied;
}

export async function reconcileSeriesPlayback(
  seriesId: string,
  opts?: { seasonNumber?: number; episodeNumber?: number },
): Promise<LibrarySeries | null> {
  const series = loadSeries().find((item) => item.id === seriesId);
  if (!series) return null;
  if (needsBleachRepair(series)) return series;
  const matches = (ep: LibraryEpisode) =>
    (opts?.seasonNumber == null || ep.seasonNumber === opts.seasonNumber) &&
    (opts?.episodeNumber == null || ep.episodeNumber === opts.episodeNumber);

  let changed = false;
  let needsPlex = false;
  let seasons = series.seasons.map((season) => ({
    ...season,
    episodes: season.episodes.map((ep) => {
      if (!matches(ep)) return ep;
      if (hasValidLocalFile(ep.file)) {
        if (ep.status !== "available" || ep.playbackSource !== "movviz") {
          changed = true;
          return {
            ...ep,
            status: "available" as const,
            playbackSource: "movviz" as const,
            lastLocalValidationAt: Date.now(),
          };
        }
        return ep;
      }
      if (ep.status === "missing" && !ep.plexRatingKey) needsPlex = true;
      return ep;
    }),
  }));

  const cfg = loadPlexConfig();
  if (needsPlex && cfg.hostname && cfg.adminToken && series.plexRatingKey) {
    const plexEpisodes = series.tmdbId === BLEACH_TMDB_ID ? (await cachedBleachPlexSnapshot(cfg, cfg.adminToken))?.items : await getShowEpisodes(cfg, series.plexRatingKey, cfg.adminToken);
    if (!plexEpisodes) return series;
    const elsewhere = filesImportedElsewhere(loadSeries(), series.id);
    const linked = series.tmdbId === BLEACH_TMDB_ID ? null : matchPlexEpisodesToLibrary(seasons, plexEpisodes.filter((pe) => !pe.file?.path || !elsewhere.has(physicalSuffixKey(pe.file.path))), loadPathMappings());
    seasons = seasons.map((season) => ({
      ...season,
      episodes: season.episodes.map((ep) => {
        if (!matches(ep)) return ep;
        const plexEp = linked
          ? linked.get(`${season.seasonNumber}-${ep.episodeNumber}`)
          : plexEpisodes.find((candidate) => candidate.seasonNumber === ep.seasonNumber && candidate.episodeNumber === ep.episodeNumber);
        if (!plexEp) return ep;
        const nextFile = toLibraryFileReconciled(plexEp, ep.file) ?? ep.file;
        changed = true;
        return {
          ...ep,
          status: "available" as const,
          file: nextFile,
          playbackSource: hasValidLocalFile(nextFile) ? "movviz" as const : "plex" as const,
          plexRatingKey: plexEp.ratingKey,
          lastPlexSyncAt: Date.now(),
        };
      }),
    }));
  }

  if (!changed) return series;
  // Lue avant l'appel à Plex : seuls nos changements s'appliquent sur la version actuelle.
  const current = getSeries(series.id);
  return updateSeries(series.id, { seasons: current ? mergeSeasonsOntoCurrent(series.seasons, seasons, current.seasons) : seasons });
}

/**
 * Walking every Plex show to resolve Bleach's identity takes seconds, and a
 * title page used to pay for it on every open. One shared snapshot, kept ten
 * minutes and shared by concurrent callers; a failed walk is never cached.
 */
const gBleachSnapshot = globalThis as typeof globalThis & { __movvizBleachSnapshot?: { at: number; value: Promise<BleachPlexSnapshot | null> } };
const BLEACH_SNAPSHOT_TTL_MS = 10 * 60_000;
function cachedBleachPlexSnapshot(cfg: PlexServerConfig, token: string): Promise<BleachPlexSnapshot | null> {
  const cached = gBleachSnapshot.__movvizBleachSnapshot;
  if (cached && Date.now() - cached.at < BLEACH_SNAPSHOT_TTL_MS) return cached.value;
  const value = getBleachPlexSnapshot(cfg, token).then((snapshot) => {
    if (!snapshot && gBleachSnapshot.__movvizBleachSnapshot?.value === value) gBleachSnapshot.__movvizBleachSnapshot = undefined;
    return snapshot;
  }, (error) => {
    if (gBleachSnapshot.__movvizBleachSnapshot?.value === value) gBleachSnapshot.__movvizBleachSnapshot = undefined;
    throw error;
  });
  gBleachSnapshot.__movvizBleachSnapshot = { at: Date.now(), value };
  return value;
}

/**
 * Opening a title page must never wait on Plex nor on disk checks: the page
 * answers at once from Movviz's own state and this reconciles one series in
 * the background (at most once a minute per series). Returns true while a
 * reconciliation is running or just started, so the page knows to re-read.
 */
const gSeriesReconcile = globalThis as typeof globalThis & { __movvizSeriesReconcile?: Map<string, { running: boolean; last: number }> };
const SERIES_RECONCILE_MIN_INTERVAL_MS = 60_000;
export function scheduleSeriesPlaybackReconcile(seriesId: string): boolean {
  const state = (gSeriesReconcile.__movvizSeriesReconcile ??= new Map());
  const entry = state.get(seriesId) ?? { running: false, last: 0 };
  state.set(seriesId, entry);
  if (entry.running) return true;
  if (Date.now() - entry.last < SERIES_RECONCILE_MIN_INTERVAL_MS) return false;
  entry.running = true;
  // After the response has left: the synchronous file checks must not delay it.
  setTimeout(() => {
    reconcileSeriesPlayback(seriesId)
      .catch((error) => console.warn("[plex] series reconcile failed:", error instanceof Error ? error.message : error))
      .finally(() => { entry.running = false; entry.last = Date.now(); });
  }, 50);
  return true;
}

/**
 * Full-reconcile step: find movies & series that Movviz knows from Plex but
 * Plex no longer reports at all (deleted from disk). Mark their episodes as
 * missing instead of showing stale "available" counts.  Never removes the
 * series/movie record — the user keeps their history and monitoring.
 */
function markMissingFromPlex(seenMovieTmdbIds: Set<number>, seenSeriesTmdbIds: Set<number>) {
  for (const movie of loadMovies()) {
    if (movie.plexRatingKey && !seenMovieTmdbIds.has(movie.tmdbId)) {
      if (hasValidLocalFile(movie.file)) {
        updateMovie(movie.id, {
          status: "available",
          plexRatingKey: null,
          plexMediaInfo: null,
          playbackSource: "movviz",
          plexLinkStatus: "failed",
          lastPlexSyncAt: Date.now(),
          lastLocalValidationAt: Date.now(),
        });
        continue;
      }
      updateMovie(movie.id, {
        status: "missing",
        file: null,
        activeInfoHash: null,
        plexRatingKey: null,
        plexMediaInfo: null,
      });
    }
  }

  for (const series of loadSeries()) {
    if (needsBleachRepair(series)) continue;
    if (series.plexRatingKey && !seenSeriesTmdbIds.has(series.tmdbId)) {
      const newSeasons = series.seasons.map((s) => ({
        ...s,
        episodes: s.episodes.map((ep) => ({
          ...ep,
          ...(hasValidLocalFile(ep.file)
            ? { status: "available" as const, playbackSource: "movviz" as const, lastLocalValidationAt: Date.now() }
            : { status: "missing" as const, file: null, activeInfoHash: null }),
          plexRatingKey: null,
          plexLinkStatus: "failed" as const,
          lastPlexSyncAt: Date.now(),
        })),
      }));
      updateSeries(series.id, { seasons: newSeasons, plexRatingKey: null });
    }
  }
}

/**
 * Tell Plex to rescan its movie/show sections right after a fresh grab lands
 * in the library folder, instead of waiting for Plex's own scan interval
 * (which can be minutes to hours) to notice it. Best-effort and
 * fire-and-forget by design — a slow or unreachable Plex server should never
 * hold up the import callback that triggers this.
 */
export async function refreshPlexLibraryFor(kind: "movie" | "tv"): Promise<void> {
  const cfg = loadPlexConfig();
  if (!cfg.hostname || !cfg.adminToken) return;
  const sections = await getLibrarySections(cfg, cfg.adminToken);
  const targetType = kind === "movie" ? "movie" : "show";
  await Promise.all(
    sections.filter((s) => s.type === targetType).map((s) => refreshSection(cfg, cfg.adminToken!, s.key))
  );
}
