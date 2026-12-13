import { pathsCaseInsensitive } from "@/lib/library/pathCase";
import { runReplacementAttempt, isReplacementError, hasReplacementRecord } from "@/lib/library/replacementRetry";
import { getMovie, updateMovie, getSeries, updateSeries, loadMovies, loadSeries } from "@/lib/library/store";
import { encodeLibraryRef, type LibraryFile } from "@/lib/library/types";
import { pathFor } from "@/lib/library/renamePath";
import { emitNotification } from "@/lib/notifications/store";
import { refreshPlexLibraryFor, scheduleLibrarySyncSoon } from "@/lib/plex/librarySync";
import { logActivity } from "@/lib/activity/store";
import { logActivityV2, createMediaRef, createReleaseRef, createImportRef } from "@/lib/activity/v2/store";
import { notifySeerrStatus } from "@/lib/seerr/mediaMap";
import { takePendingVersionIntent, peekPendingVersionIntent } from "@/lib/library/pendingVersionIntent";
import { takeManualGrab, peekManualGrab } from "@/lib/library/manualGrab";
import { addVersion, setPrimaryFile } from "@/lib/library/versions";
import { ENGINE_BASE, engineHeaders } from "@/lib/engine/server";
import { offlineInstancesSnapshot } from "@/lib/engine/stateFile";
import { matchesBlockedWord, loadReleaseRules } from "@/lib/library/releaseRules";
import { recordDecision } from "@/lib/library/decisionLog";
import { withKeyLock } from "@/lib/library/locks";
import { probeMovieInBackground, probeEpisodeInBackground } from "@/lib/playback/engine/probeLibrary";
import { resolveImportedSeasonAssociation } from "@/lib/library/importAssociation";
import path from "node:path";
import fsp from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { constants as fsConstants } from "node:fs";
import { BLEACH_TMDB_ID, bleachToTmdb, bleachCourForEpisode, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";
import { bleachFilePresentation } from "@/lib/metadata/bleachPlexIdentity";
import type { EpisodePlacement } from "@/lib/engine/episodePlacement";
import type { LibrarySeries } from "@/lib/library/types";
import { parseRelease } from "@/lib/naming/parser";
import { repairCombinedEpisodesUnderLock } from "@/lib/library/combinedEpisodes";

export interface ImportedFile {
  path: string;
  quality: string | null;
  resolution: string | null;
  videoCodec: string | null;
  audioCodec: string | null;
  hdr: string | null;
  source: string | null;
  size: number;
  season?: number | null;
  episode?: number | null;
  /** Set when one file covers a combined range of episodes (e.g. S04E01E02) — see src/lib/naming/parser.ts. */
  episodeEnd?: number | null;
  episodePlacement?: EpisodePlacement;
  /** Le fichier attend dans le dossier d'attente du moteur (`.movviz-incoming`) : nom final que la bibliothèque doit lui rendre. */
  stagedFor?: string;
}

/** No post-import renaming: the engine must install the physical coordinates
 * before callback, and those identities must match the grab intent.
 *
 * The intent normally comes from the episode's persisted claim (activeInfoHash +
 * activeEpisodePlacement). When that claim is gone — the episode carries no
 * claim at all, e.g. a long pack whose claims were lost while it downloaded —
 * the engine's own placement is still fully verified below (Bleach mapping,
 * Plex folder, physical file name), so the file is accepted; but only to fill
 * an empty episode or confirm the very same file, never to replace another
 * file without a claim. An episode claimed by ANOTHER download stays refused.
 *
 * Each file is checked on its own: one unverifiable file no longer rejects the
 * whole pack (366 episodes of an integral were lost to that). The import only
 * fails when no file at all can be verified. */
export function validateBleachImportedFiles(series: LibrarySeries, files: ImportedFile[], infoHash?: string): ImportedFile[] {
  if (series.tmdbId !== BLEACH_TMDB_ID) return files;
  const accepted: ImportedFile[] = [];
  const errors: string[] = [];
  for (const file of files) {
    try { accepted.push(validateBleachImportedFile(series, file, infoHash)); }
    catch (err) { errors.push((err as Error).message); }
  }
  if (errors.length) {
    if (!accepted.length) throw new Error(errors[0]);
    const counts = [...errors.reduce((m, e) => m.set(e, (m.get(e) ?? 0) + 1), new Map<string, number>())].map(([e, n]) => `${e}×${n}`).join(", ");
    console.warn(`[import] Bleach : ${accepted.length} fichier(s) accepté(s), ${errors.length} écarté(s) (${counts})`);
  }
  return accepted;
}

function validateBleachImportedFile(series: LibrarySeries, file: ImportedFile, infoHash?: string): ImportedFile {
  {
    const mapping = file.episodePlacement;
    if (!mapping || !infoHash) throw new Error("bleach_import_identity_unverified");
    const { source, library, placement } = mapping;
    if (mapping.presentation) {
      const expected = bleachFilePresentation(library.season === 17 ? "tybw" : "original");
      if (Object.entries(expected).some(([key, value]) => mapping.presentation?.[key as keyof typeof expected] !== value) ||
          pathFor(file.path).basename(pathFor(file.path).dirname(pathFor(file.path).dirname(file.path))) !== expected.folder) throw new Error("bleach_import_folder_unverified");
    }
    const valid = (c: typeof library) => c && Number.isSafeInteger(c.season) && c.season >= 0 && c.season <= 17 && Number.isSafeInteger(c.episode) && c.episode >= 1 && c.episode <= 1000 && (c.episodeEnd == null || (Number.isSafeInteger(c.episodeEnd) && c.episodeEnd >= c.episode && c.episodeEnd <= 1000));
    if (![source, library, placement].every(valid)) throw new Error("bleach_import_identity_unverified");
    const end = library.episodeEnd ?? library.episode;
    if (file.season !== library.season || file.episode !== library.episode || (file.episodeEnd ?? library.episode) !== end) throw new Error("bleach_import_identity_mismatch");
    for (let episodeNumber = library.episode; episodeNumber <= end; episodeNumber++) {
      const ep = series.seasons.find(s => s.seasonNumber === library.season)?.episodes.find(e => e.episodeNumber === episodeNumber);
      const offset = episodeNumber - library.episode;
      const expected = ep?.activeEpisodePlacement;
      const replay = ep?.lastImportedInfoHash === infoHash && samePath(diskPathOf(ep.file) ?? "", file.path);
      if (!ep) throw new Error("bleach_import_intent_unverified");
      if (!replay) {
        if (ep.activeInfoHash === infoHash && expected) {
          if (expected.source.season !== source.season || expected.source.episode !== source.episode + offset || expected.placement.season !== placement.season || expected.placement.episode !== placement.episode + offset || JSON.stringify(expected.presentation ?? null) !== JSON.stringify(mapping.presentation ?? null)) throw new Error("bleach_import_intent_unverified");
        } else if (ep.activeInfoHash && ep.activeInfoHash !== infoHash) {
          throw new Error("bleach_import_claimed_elsewhere");
        } else if (ep.file && !samePath(diskPathOf(ep.file) ?? "", file.path)) {
          // No claim: never replace an existing, different file.
          throw new Error("bleach_unclaimed_replacement");
        }
      }
      const tmdb = bleachToTmdb(library.season, episodeNumber);
      const cour = mapping.presentation?.seriesPart === "tybw" ? bleachCourForEpisode(episodeNumber) : null;
      const placementVerified = cour ? placement.season === cour.part && placement.episode + offset === episodeNumber - cour.offset :
        (placement.season === library.season && placement.episode + offset === episodeNumber) || (placement.season === tmdb?.seasonNumber && placement.episode + offset === tmdb.episodeNumber);
      if (!tmdb || !placementVerified) throw new Error("bleach_import_placement_unverified");
    }
    const physical = parseRelease(pathFor(file.path).basename(file.path));
    const rawRange = pathFor(file.path).basename(file.path).match(/S\d{1,2}E(\d{1,3})(?:-E?|E)(\d{1,3})(?=[^\d]|$)/i);
    const physicalEnd = rawRange ? Number(rawRange[2]) : physical.episodeEnd ?? placement.episode;
    if (physical.season !== placement.season || physical.episode !== placement.episode || physicalEnd !== (placement.episodeEnd ?? placement.episode)) throw new Error("bleach_physical_name_mismatch");
    return file;
  }
}

/** A file re-imported where it already is (same path, same size) is not a
 *  new arrival: it keeps its first date, or it would jump back to the top of
 *  « Épisodes récemment ajoutés » every time it is seen again. */
export function firstAddedAt(existing: { path: string; size: number; addedAt: number } | null | undefined, path: string, size: number): number {
  return existing && existing.path === path && existing.size === size && existing.addedAt > 0 ? existing.addedAt : Date.now();
}

export type LibraryImportRef =
  | { kind: "movie"; movieId: string }
  | { kind: "season"; seriesId: string; season: number }
  | { kind: "series"; seriesId: string }
  | { kind: "episode"; seriesId: string; season: number; episode: number };

/** True when `episodeNumber` is the file's episode, or falls inside its combined-episode range. */
function movedFileCoversEpisode(f: ImportedFile, episodeNumber: number): boolean {
  if (f.episode == null) return false;
  if (f.episode === episodeNumber) return true;
  return f.episodeEnd != null && episodeNumber > f.episode && episodeNumber <= f.episodeEnd;
}

/**
 * Several files of one import carrying the very same range (S01E10-E19 on
 * each) did not each hold ten episodes: the range was the release's, copied
 * onto every file. Kept, it linked the first file to every episode of the
 * range. Such a range is dropped — each file then only stands for its first
 * episode, and the duplicates claim nothing they cannot prove. A range only
 * one file carries (a real double episode) is untouched.
 */
export function dropSharedRanges<T extends { season?: number | null; episode?: number | null; episodeEnd?: number | null }>(files: T[]): T[] {
  const key = (f: T) => `${f.season ?? "?"}:${f.episode}-${f.episodeEnd}`;
  const counts = new Map<string, number>();
  for (const f of files) if (f.episodeEnd != null && f.episode != null) counts.set(key(f), (counts.get(key(f)) ?? 0) + 1);
  return files.map((f) => (f.episodeEnd != null && (counts.get(key(f)) ?? 0) > 1 ? { ...f, episodeEnd: null } : f));
}

/** The file for an episode: one numbered exactly like it first, a range only as a fallback. */
export function fileForEpisode<T extends ImportedFile>(files: T[], episodeNumber: number): T | undefined {
  return files.find((f) => f.episode === episodeNumber) ?? files.find((f) => movedFileCoversEpisode(f, episodeNumber));
}

/**
 * Season-part normalization for SINGLE-SEASON series only (DVD-ordering
 * splits — e.g. Disjointed: a "S02" release covering S1E11-20, matched via
 * partPackInfo in matching.ts). A file parsed as season N ≥ 2 of a
 * single-season show has its episode numbers translated into the season's
 * own numbering: season episode = (N-1)*ceil(total/N) + fileEpisode. This
 * runs BEFORE every season-consistency guard and episode match below, so
 * those stay exactly as they were for every normal file. Files that don't
 * map into the season's range are left untouched and fail the season guard
 * as before — no behaviour change. Multi-season series are never touched
 * (their S02 files belong to a real season 2).
 */
function normalizePartFiles(series: { seasons: Array<{ episodes: Array<unknown> }> }, files: ImportedFile[]): ImportedFile[] {
  if (series.seasons.length !== 1) return files;
  const total = series.seasons[0]?.episodes.length ?? 0;
  if (total < 2) return files;
  return files.map((f) => {
    if (f.season == null || f.season < 2 || f.episode == null) return f;
    const partSize = Math.ceil(total / f.season);
    const episode = (f.season - 1) * partSize + f.episode;
    if (episode < 1 || episode > total) return f;
    return { ...f, season: 1, episode };
  });
}

interface EpisodeLike {
  status: string;
  activeInfoHash: string | null;
}

/**
 * A multi-episode-target grab (season/series pack, or an episode grab that
 * fell back to one) can leave some of its targeted episodes without a
 * matching file — a filename that doesn't parse cleanly, an odd episode
 * numbering scheme, etc. Since the torrent this callback fires for is fully
 * imported, nothing more is ever coming for that episode from this grab: if
 * we leave it as "downloading" it stays stuck forever, because its
 * activeInfoHash now points at a completed/imported torrent that
 * reconcileDownloadingItems will never consider "gone". Release it back to
 * "missing" here instead so the next search tries again.
 */
function releaseIfOrphaned<T extends EpisodeLike>(ep: T, infoHash: string | undefined): T {
  if (infoHash && ep.status === "downloading" && ep.activeInfoHash === infoHash) {
    return { ...ep, status: "missing", activeInfoHash: null };
  }
  return ep;
}

function refreshLoose(kind: "movie" | "tv") {
  void refreshPlexLibraryFor(kind).catch(() => {});
  // Tells Plex to scan; this schedules Movviz's OWN sync (the one that
  // actually picks up plexRatingKey/plexUrl) shortly after, instead of
  // leaving a freshly-available title stuck on "En attente de synchronisation
  // Plex" until the next 5-minute scheduled pass.
  scheduleLibrarySyncSoon();
}

/**
 * Remplacement d'une version (ré-téléchargement manuel, mise à niveau
 * qualité, LOT6 « remplacer la version actuelle ») — jamais pour une
 * « version supplémentaire » (pendingMode === "add" garde explicitement les
 * deux fichiers). Sans la suppression de l'ancien fichier, celui-ci reste
 * dans Plex comme une seconde version du même film : la lecture est résolue
 * via Plex (ratingKey → /library/metadata → version primaire), qui continue
 * de servir l'ANCIENNE version — le bug « le fichier ne change pas » après
 * un ré-téléchargement (observé en direct : Alita SBS → version non-SBS
 * téléchargée, lecture encore en SBS).
 */

/** Racines bibliothèque du moteur (completedPath de chaque instance) —
 *  tout chemin supprimé/renommé doit vivre sous l'une d'elles. */
export async function engineLibraryRoots(): Promise<string[]> {
  try {
    const res = await fetch(`${ENGINE_BASE}/instances`, {
      headers: engineHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`engine instances: ${res.status}`);
    const { instances } = await res.json() as { instances?: Array<{ completedPath?: string }> };
    const roots = (instances ?? [])
      .map((i) => i.completedPath ?? "")
      .filter(Boolean)
      .map((p) => pathFor(p).resolve(p));
    if (roots.length > 0) return roots;
  } catch {
    // L'état local du moteur conserve les racines quand son API est
    // temporairement indisponible pendant le callback d'import.
  }
  return offlineInstancesSnapshot().map((i) => i.completedPath).filter(Boolean).map((p) => pathFor(p).resolve(p));
}

/** Vrai si `resolved` (déjà résolu) vit sous l'une des racines — comparaison
 *  insensible à la casse sur Windows (le chemin enregistré peut différer du
 *  completedPath configuré par la casse). `resolved` n'est jamais la racine
 *  elle-même. */
function isUnderLibraryRoot(resolved: string, sep: string, roots: string[], caseSensitive: boolean): boolean {
  const needle = caseSensitive ? resolved : resolved.toLowerCase();
  return roots.some((root) => {
    const candidate = caseSensitive ? root : root.toLowerCase();
    return needle.startsWith(candidate + sep) && needle.length > candidate.length + sep.length;
  });
}

/** Suppression d'un fichier bibliothèque — JAMAIS récursive (unlink simple),
 *  uniquement sous une racine completedPath du moteur, profondeur ≥ 2 et nom
 *  de base assaini (AGENTS.md — gardes de suppression obligatoires). */
export async function deleteLibraryFile(filePath: string, roots: string[]): Promise<void> {
  const p = pathFor(filePath);
  const resolved = p.resolve(filePath);
  // Un ancien fichier déjà absent ne bloque pas un callback rejoué.
  const stat = await fsp.lstat(resolved).catch((err: NodeJS.ErrnoException) => {
    if (err.code === "ENOENT") return null;
    throw err;
  });
  if (!stat) return;
  if (!stat.isFile()) throw new Error(`Remplacement refusé : ancien chemin non régulier (${resolved})`);
  if (!isUnderLibraryRoot(resolved, p.sep, roots, !pathsCaseInsensitive())) {
    throw new Error(`Remplacement refusé : ancien fichier hors bibliothèque du moteur (${resolved})`);
  }
  const depth = resolved.split(p.sep).filter(Boolean).length;
  if (depth < 2) throw new Error(`Remplacement refusé : chemin trop court (${resolved})`);
  const name = p.basename(resolved).replace(/[/\\:]/g, "_").replace(/\.\.+/g, "_");
  if (!name || name === "." || name === "..") throw new Error(`Remplacement refusé : nom invalide (${resolved})`);
  await fsp.unlink(resolved);
}

/** Suffixe de collision ajouté par le moteur (AbstractBackend.avoidCollision) :
 *  « (2) », « (3) »… collé juste AVANT l'extension quand le nom final attendu
 *  est déjà occupé sur disque au moment du renommage. Il est donc à chercher
 *  sur le nom SANS extension : « Série - S01E01 (2).mkv » ne se termine pas
 *  par « (2) ». Retourne le nom de fichier complet, extension comprise. */
export function stripCollisionSuffix(fileName: string, p: typeof path.posix): string {
  const ext = p.extname(fileName);
  const stem = ext ? fileName.slice(0, fileName.length - ext.length) : fileName;
  const canonical = stem.replace(/ \((\d{1,3})\)$/, "");
  return canonical === stem ? fileName : canonical + ext;
}

/** Chemin réel sur le disque — `path` peut être le chemin vu côté Plex quand
 *  il diffère du disque local (voir LibraryFile.diskPath). Toute suppression
 *  ou tout renommage doit viser le disque, jamais la vue Plex. */
function diskPathOf(file: { path: string; diskPath?: string } | null | undefined): string | null {
  return file ? (file.diskPath || file.path || null) : null;
}

/** Comparaison de chemins — insensible à la casse sur Windows et macOS, comme isUnderLibraryRoot. */
function samePath(a: string, b: string): boolean {
  return pathsCaseInsensitive() ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/** Installe et valide les nouveaux fichiers avant de retirer les anciens.
 * Une sauvegarde permet de restaurer l'ancien si le renommage échoue. */
export async function finalizeReplacedFiles(oldPaths: string[], newPaths: string[], roots: string[], expectedSizes = new Map<string, number>(), preserveIncomingPath = false, stagedDestinations = new Map<string, string>()): Promise<Map<string, string>> {
  const validate = (file: string) => {
    if (!isUnderLibraryRoot(file, pathFor(file).sep, roots, !pathsCaseInsensitive())) throw new Error(`Remplacement refusé : hors bibliothèque du moteur (${file})`);
  };
  const incoming = await Promise.all(newPaths.filter(Boolean).map(async original => {
    const p = pathFor(original), source = p.resolve(original);
    validate(source);
    const staged = stagedDestinations.get(original);
    if (staged) validate(p.resolve(staged));
    const stat = await fsp.lstat(source), expected = expectedSizes.get(original);
    if (!stat.isFile() || !stat.size || (expected != null && expected > 0 && expected !== stat.size)) throw new Error(`Remplacement refusé : fichier incomplet (${source} : ${stat.size} octets sur le disque, ${expected ?? "?"} attendus)`);
    // Fichier du dossier d'attente : son nom final est celui annoncé par le moteur, jamais son emplacement d'attente.
    const destination = staged ? p.resolve(staged) : preserveIncomingPath ? source : p.join(p.dirname(source), stripCollisionSuffix(p.basename(source), p));
    return { original, source, destination, size: stat.size };
  }));
  if (!incoming.length) throw new Error("Remplacement refusé : aucun fichier importé");
  const oldFiles: string[] = [];
  for (const original of oldPaths.filter(Boolean)) {
    const old = pathFor(original).resolve(original);
    validate(old);
    try {
      const stat = await fsp.lstat(old);
      if (!stat.isFile()) throw new Error(`Remplacement refusé : ancien fichier invalide (${old})`);
      if (!oldFiles.some(file => samePath(file, old))) oldFiles.push(old);
    } catch (err) { if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err; }
  }
  for (const file of incoming) {
    if (incoming.some(other => other !== file && samePath(other.destination, file.destination))) throw new Error("Remplacement refusé : noms finaux identiques");
    if (samePath(file.source, file.destination)) continue;
    const occupant = await fsp.lstat(file.destination).catch((err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") return null;
      throw err;
    });
    // Nom final déjà pris par un autre fichier : il est remplacé comme un
    // ancien fichier (mis de côté, restauré en cas d'échec, supprimé ensuite).
    if (occupant && !oldFiles.some(old => samePath(old, file.destination))) {
      if (!occupant.isFile()) throw new Error(`Remplacement refusé : destination non régulière (${file.destination})`);
      validate(file.destination);
      oldFiles.push(file.destination);
    }
  }
  const backups = new Map<string, string>();
  const installed: typeof incoming = [];
  const renamed = new Map<string, string>();
  try {
    for (const old of oldFiles) {
      if (incoming.some(file => samePath(file.source, old))) continue;
      if (incoming.some(file => samePath(file.destination, old))) {
        const backup = `${old}.movviz-replace-${randomUUID()}`;
        await fsp.rename(old, backup);
        backups.set(old, backup);
      }
    }
    for (const file of incoming) {
      if (!samePath(file.source, file.destination)) {
        await fsp.mkdir(pathFor(file.destination).dirname(file.destination), { recursive: true });
        await fsp.rename(file.source, file.destination);
        installed.push(file);
        renamed.set(file.original, file.destination);
      }
      const stat = await fsp.lstat(file.destination);
      if (!stat.isFile() || stat.size !== file.size) throw new Error(`Remplacement refusé : installation incomplète (${file.destination})`);
    }
    for (const old of oldFiles) {
      if (incoming.some(file => samePath(file.source, old))) continue;
      const retired = backups.get(old) ?? old;
      if (!backups.has(old) && incoming.some(file => samePath(file.destination, old))) continue;
      await deleteLibraryFile(retired, roots);
    }
  } catch (err) {
    const failures: string[] = [];
    for (const file of installed.reverse()) {
      try { await fsp.rename(file.destination, file.source); }
      catch (rollback) { failures.push((rollback as Error).message); }
    }
    for (const [old, backup] of backups) {
      try {
        try { await fsp.lstat(old); throw new Error(`destination occupée (${old})`); }
        catch (occupied) { if ((occupied as NodeJS.ErrnoException).code !== "ENOENT") throw occupied; }
        await fsp.rename(backup, old);
      } catch (rollback) { failures.push(`Sauvegarde conservée ${backup} : ${(rollback as Error).message}`); }
    }
    if (failures.length) throw new Error(`${(err as Error).message}; restauration : ${failures.join("; ")}`);
    throw err;
  }
  return renamed;
}

/** Sort un fichier du dossier d'attente pour en faire une version supplémentaire : nom final libre, « (n) » si occupé. */
export async function settleStagedAsExtraVersion(staged: string, stagedFor: string, roots: string[]): Promise<string> {
  const p = pathFor(staged);
  const source = p.resolve(staged), canonical = p.resolve(stagedFor);
  for (const file of [source, canonical]) {
    if (!isUnderLibraryRoot(file, p.sep, roots, !pathsCaseInsensitive())) throw new Error(`Import refusé : hors bibliothèque du moteur (${file})`);
  }
  const ext = p.extname(canonical), base = canonical.slice(0, canonical.length - ext.length);
  let candidate = canonical;
  for (let n = 2; await fsp.lstat(candidate).then(() => true, () => false); n++) candidate = `${base} (${n})${ext}`;
  await fsp.mkdir(p.dirname(candidate), { recursive: true });
  await fsp.rename(source, candidate);
  return candidate;
}

/** Variante film : un seul ancien fichier, un seul nouveau. */
async function finalizeReplacePath<T extends { path: string; size?: number }>(movie: { file: LibraryFile | null }, newFile: T, roots: string[], stagedFor?: string): Promise<T> {
  const oldPath = diskPathOf(movie.file);
  const renamed = await finalizeReplacedFiles(oldPath ? [oldPath] : [], [newFile.path], roots, new Map([[newFile.path, newFile.size ?? 0]]), false, new Map(stagedFor ? [[newFile.path, stagedFor]] : []));
  const finalPath = renamed.get(newFile.path);
  return finalPath ? { ...newFile, path: finalPath, diskPath: finalPath } : newFile;
}

/**
 * Même finalisation, côté séries. Un épisode qui reçoit un fichier alors
 * qu'il en avait DÉJÀ un est un remplacement — sélection manuelle d'une autre
 * release, ré-téléchargement, montée en qualité. Sans ça l'ancien fichier
 * reste sur le disque, Plex garde les deux versions et continue de servir
 * l'ancienne, et la nouvelle traîne sous un nom « … S01E01 (2).mkv ».
 * Les racines du moteur ne sont interrogées que s'il y a réellement quelque
 * chose à supprimer ou à renommer.
 */
async function finalizeEpisodeReplacements(oldPaths: string[], files: ImportedFile[]): Promise<Map<string, string>> {
  const newPaths = files.map((f) => f.path).filter(Boolean);
  const hasCollisionSuffix = newPaths.some((p) => {
    const np = pathFor(p);
    const base = np.basename(np.resolve(p));
    return stripCollisionSuffix(base, np) !== base;
  });
  const explicit = files.some(f => f.episodePlacement);
  const stagedDestinations = new Map(files.filter(f => f.stagedFor).map(f => [f.path, f.stagedFor as string]));
  if (oldPaths.length === 0 && !hasCollisionSuffix && !explicit && stagedDestinations.size === 0) return new Map();
  return finalizeReplacedFiles(oldPaths, newPaths, await engineLibraryRoots(), new Map(files.map(f => [f.path, f.size])), explicit, stagedDestinations);
}

/** Un épisode connu garde son nom canonique même si le moteur a interprété
 *  autrement le nom de la release (ex. S04E15 téléchargé sous S04E16 (2)).
 *  L'ancien reste récupérable jusqu'à ce que le nouveau soit installé.
 *  Aucun fichier tiers n'est écrasé et les deux chemins restent sous les
 *  racines de bibliothèque validées. */
async function replaceOneEpisodeFile(oldPath: string, newPath: string, expectedSize: number, roots: string[], stagedFor?: string): Promise<string> {
  const incomingPath = pathFor(newPath);
  const incoming = incomingPath.resolve(newPath);
  const valid = (candidate: string) => isUnderLibraryRoot(candidate, pathFor(candidate).sep, roots, !pathsCaseInsensitive());
  if (!valid(incoming)) throw new Error(`Remplacement refusé : nouveau fichier hors bibliothèque du moteur (${incoming})`);
  const incomingStat = await fsp.lstat(incoming);
  if (!incomingStat.isFile() || incomingStat.size === 0) throw new Error(`Remplacement refusé : nouveau fichier invalide (${incoming})`);
  if (expectedSize > 0 && incomingStat.size !== expectedSize) throw new Error(`Remplacement refusé : nouveau fichier incomplet (${incoming} : ${incomingStat.size} octets sur le disque, ${expectedSize} attendus)`);
  const storedOld = pathFor(oldPath).resolve(oldPath);
  // Plex peut enregistrer le même fichier sous un autre mount. Dans ce cas,
  // le nom d'épisode demeure fiable, mais son chemin Plex n'est pas celui
  // du moteur : le chercher dans le dossier où le moteur vient d'importer.
  // Un fichier du dossier d'attente vit hors du dossier de l'épisode : c'est le nom final annoncé qui donne le dossier.
  const home = stagedFor ? incomingPath.resolve(stagedFor) : incoming;
  const old = valid(storedOld) ? storedOld : incomingPath.join(incomingPath.dirname(home), pathFor(oldPath).basename(storedOld));
  if (!valid(old)) throw new Error(`Remplacement refusé : ancien chemin hors bibliothèque du moteur (${storedOld})`);
  if (!valid(storedOld)) {
    const external = await fsp.lstat(storedOld).catch((err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") return null;
      throw err;
    });
    if (external) throw new Error(`Remplacement refusé : ancien fichier encore présent hors bibliothèque du moteur (${storedOld})`);
  }
  const p = pathFor(old);
  const destination = p.join(p.dirname(old), p.basename(old, p.extname(old)) + incomingPath.extname(incoming));
  if (!valid(destination)) throw new Error(`Remplacement refusé : destination hors bibliothèque du moteur (${destination})`);
  if (samePath(incoming, destination)) {
    if (!samePath(old, incoming)) await deleteLibraryFile(old, roots);
    return destination;
  }
  const occupied = await fsp.lstat(destination).catch((err: NodeJS.ErrnoException) => {
    if (err.code === "ENOENT") return null;
    throw err;
  });
  // Un autre fichier occupe déjà le nom final : il est remplacé (mis de côté,
  // restauré si l'installation échoue, supprimé une fois le nouveau en place).
  const occupant = occupied && !samePath(destination, old) ? occupied : null;
  if (occupant && !occupant.isFile()) throw new Error(`Remplacement refusé : destination non régulière (${destination})`);
  const oldStat = await fsp.lstat(old).catch((err: NodeJS.ErrnoException) => {
    if (err.code === "ENOENT") return null;
    throw err;
  });
  if (oldStat && !oldStat.isFile()) throw new Error(`Remplacement refusé : ancien chemin non régulier (${old})`);
  const pending = `${destination}.movviz-pending-${randomUUID()}`;
  let copied = false;
  try {
    await fsp.rename(incoming, pending);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EXDEV") throw err;
    await fsp.copyFile(incoming, pending, fsConstants.COPYFILE_EXCL);
    copied = true;
  }
  try {
    const pendingStat = await fsp.lstat(pending);
    if (!pendingStat.isFile() || pendingStat.size !== incomingStat.size) throw new Error(`Remplacement refusé : fichier en attente incomplet (${pending})`);
  } catch (err) {
    if (!copied) await fsp.rename(pending, incoming);
    else await fsp.unlink(pending);
    throw err;
  }
  const backup = `${old}.movviz-replace-${randomUUID()}`;
  const occupantBackup = `${destination}.movviz-replace-${randomUUID()}`;
  let oldStaged = false;
  let occupantStaged = false;
  try {
    if (oldStat) {
      await fsp.rename(old, backup);
      oldStaged = true;
    }
    if (occupant) {
      await fsp.rename(destination, occupantBackup);
      occupantStaged = true;
    }
    await fsp.rename(pending, destination);
  } catch (err) {
    if (occupantStaged) {
      try { await fsp.rename(occupantBackup, destination); }
      catch (restoreError) {
        throw new Error(`Remplacement interrompu : fichier existant conservé dans ${occupantBackup}; restauration impossible : ${(restoreError as Error).message}`, { cause: err });
      }
    }
    if (oldStaged) {
      try { await fsp.rename(backup, old); }
      catch (restoreError) {
        throw new Error(`Remplacement interrompu : ancien épisode conservé dans ${backup}; restauration impossible : ${(restoreError as Error).message}`, { cause: err });
      }
    }
    if (!copied) await fsp.rename(pending, incoming);
    else await fsp.unlink(pending);
    throw err;
  }
  // Le nouveau est maintenant au chemin canonique. Un échec de nettoyage ne
  // doit pas faire retenter le callback avec un chemin entrant déjà déplacé.
  if (oldStaged) await fsp.unlink(backup).catch((err) => console.error(`[import] ancien épisode installé mais sauvegarde temporaire non supprimée (${backup}): ${(err as Error).message}`));
  if (occupantStaged) await fsp.unlink(occupantBackup).catch((err) => console.error(`[import] fichier remplacé mais sauvegarde temporaire non supprimée (${occupantBackup}): ${(err as Error).message}`));
  if (copied) await fsp.unlink(incoming).catch((err) => console.error(`[import] épisode installé mais copie d'arrivée non supprimée (${incoming}): ${(err as Error).message}`));
  return destination;
}

/**
 * Pré-passe commune aux trois branches séries : rejoue l'association
 * fichier → épisode AVANT de construire le nouvel état, pour connaître les
 * fichiers remplacés (à supprimer) et ramener les nouveaux à leur nom final.
 * Le `Map` retourné traduit chemin importé → chemin final.
 */
async function prepareEpisodeReplacements(
  series: { seasons: Array<{ seasonNumber: number; episodes: Array<{ episodeNumber: number; file: LibraryFile | null }> }> },
  matchFor: (seasonNumber: number, episodeNumber: number) => ImportedFile | null,
): Promise<Map<string, string>> {
  const byFile = new Map<ImportedFile, string[]>();
  for (const season of series.seasons) {
    for (const ep of season.episodes) {
      const match = matchFor(season.seasonNumber, ep.episodeNumber);
      if (!match) continue;
      const replaced = byFile.get(match) ?? [];
      const old = diskPathOf(ep.file);
      if (old) replaced.push(old);
      byFile.set(match, replaced);
    }
  }
  const renamed = new Map<string, string>();
  for (const [file, oldPaths] of byFile) {
    // One file can back two catalog entries. Never delete or replace it when
    // this import targets only one of them; the untouched episode would then
    // retain a path to a deleted file.
    if (oldPaths.some(old => series.seasons.some(s => s.episodes.some(ep => diskPathOf(ep.file) === old && matchFor(s.seasonNumber, ep.episodeNumber) !== file)))) throw new Error("shared_episode_file_replacement_unverified");
    if (oldPaths.length === 1 && !file.episodePlacement) {
      const roots = await engineLibraryRoots();
      const finalPath = await replaceOneEpisodeFile(oldPaths[0], file.path, file.size, roots, file.stagedFor);
      if (!samePath(finalPath, file.path)) renamed.set(file.path, finalPath);
    } else {
      const fallback = await finalizeEpisodeReplacements(oldPaths, [file]);
      for (const [from, to] of fallback) renamed.set(from, to);
    }
  }
  return renamed;
}

/** Same root-validated deletion pattern as deleteLibraryFile — never an
 *  arbitrary path, only one confirmed to sit under a known completed-library
 *  root. Used to remove a file quarantined by checkPostImportBlockedWord. */
async function deleteQuarantinedFile(filePath: string): Promise<void> {
  try {
    const res = await fetch(`${ENGINE_BASE}/instances`, {
      headers: engineHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return;
    const { instances } = await res.json() as { instances?: Array<{ completedPath?: string }> };
    const roots = (instances ?? []).map((i) => path.resolve(i.completedPath ?? "")).filter(Boolean);
    const resolved = path.resolve(filePath);
    if (!roots.some((root) => resolved.startsWith(root + path.sep))) return;
    await fsp.unlink(resolved).catch(() => {});
  } catch {
    // Engine unreachable — leave the file rather than guess.
  }
}

/**
 * Second-layer blocklist enforcement. The pre-grab filter (decisionGuard.ts)
 * only ever sees the INDEXER'S OWN advertised release title — confirmed live
 * that a release can ship with an actual torrent name that diverges from
 * what the indexer listed it as (e.g. indexer search result said "Japonais",
 * the real torrent was named "...SUBFRENCH..."), silently smuggling a
 * blocked term straight past the pre-download filter since there was nothing
 * to catch it on at grab time. By the time applyImportedFiles runs, the
 * engine knows the torrent's real name — checked here, in the one shared
 * import path both the engine callback and the recover-downloads fallback
 * already go through, so this closes the gap for both at once.
 */
async function checkPostImportBlockedWord(infoHash: string | undefined): Promise<string | null> {
  if (!infoHash) return null;
  try {
    const res = await fetch(`${ENGINE_BASE}/torrents/${infoHash}`, {
      headers: engineHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const detail = await res.json() as { name?: string };
    if (!detail.name) return null;
    return matchesBlockedWord(detail.name, loadReleaseRules());
  } catch {
    return null;
  }
}

/** Reverts whatever this import targeted back to "missing" so the next
 *  scheduled search retries it, and returns a human-readable label for the
 *  notification/decision log. Mirrors releaseIfOrphaned's own condition
 *  (only reverts an episode that's still "downloading" against this exact
 *  infoHash) so it never clobbers an unrelated concurrent grab. */
function revertBlockedImport(ref: LibraryImportRef, infoHash: string | undefined): string {
  if (ref.kind === "movie") {
    const movie = getMovie(ref.movieId);
    if (!movie) return "?";
    // Same guard as releaseIfOrphaned below — only revert if this movie is
    // still actually claimed by the exact torrent being quarantined. Without
    // this, a newer grab that started between the blocked torrent completing
    // and this async check running (duplicate/retried engine callback,
    // manual re-grab) would get its own in-progress state stomped back to
    // "missing" by a check that's really about the OLD, blocked download.
    if (!infoHash || movie.activeInfoHash === infoHash) {
      updateMovie(movie.id, { status: movie.file ? "available" : "missing", activeInfoHash: null });
    }
    return movie.title;
  }
  const series = getSeries(ref.seriesId);
  if (!series) return "?";
  const seasons = series.seasons.map((season) => ({
    ...season,
    episodes: season.episodes.map((ep) => releaseIfOrphaned(ep, infoHash)),
  }));
  updateSeries(series.id, { seasons });
  return ref.kind === "series" ? `${series.title} — intégrale` : ref.kind === "season" ? `${series.title} — saison ${ref.season}` : `${series.title} — ${ref.season}x${String(ref.episode).padStart(2, "0")}`;
}

/**
 * Shared implementation of the engine's import callback (and of the
 * recover-downloads fallback import): apply a list of moved files to the
 * library — flip statuses to "available", attach file metadata, log
 * activity, notify Plex/Seerr. Both callers must produce identical library
 * state, so there is exactly one implementation.
 */
export async function applyImportedFiles(ref: LibraryImportRef, files: ImportedFile[], infoHash?: string) {
  const lockKey = ref.kind === "movie" ? `movie:${ref.movieId}` : `series:${ref.seriesId}`;
  return withKeyLock(lockKey, async () => {
    const replacingMovie = ref.kind === "movie" && !!getMovie(ref.movieId)?.file && !!infoHash;
    // Épisodes : même budget que les films (1 essai + 3 reprises à 10 min, 1 h puis 3 h, puis le
    // nouveau fichier est écarté et l'ancien gardé). Sans lui, un refus de remplacement
    // renvoyait une erreur 500 que le moteur réessayait toutes les 15 s sans fin.
    const budgeted = replacingMovie || (ref.kind !== "movie" && !!infoHash && hasReplacementRecord(infoHash));
    const discard = async () => {
          const protectedPaths = [
            ...loadMovies().flatMap(movie => [movie.file, ...(movie.versions ?? [])]),
            ...loadSeries().flatMap(series => series.seasons.flatMap(season => season.episodes.map(ep => ep.file))),
          ].filter(Boolean).map(file => pathFor(diskPathOf(file)!).resolve(diskPathOf(file)!));
          const roots = await engineLibraryRoots();
          for (const file of files) {
            if (!file.path || protectedPaths.some(protectedPath => samePath(protectedPath, pathFor(file.path).resolve(file.path)))) continue;
            await deleteLibraryFile(file.path, roots);
          }
          if (ref.kind === "movie") {
            const current = getMovie(ref.movieId);
            if (current && current.activeInfoHash === infoHash) updateMovie(current.id, { status: current.file ? "available" : "missing", activeInfoHash: null });
          } else {
            // Épisodes : le nouveau fichier est écarté, donc l'épisode ne doit plus se croire en
            // téléchargement de ce torrent. Sans cela il restait « en téléchargement » à vie, sans
            // fichier, et la carte du torrent écarté restait affichée comme bloquée à 100 %.
            revertBlockedImport(ref, infoHash);
          }
    };
    let result;
    if (budgeted) {
      result = await runReplacementAttempt(infoHash!, () => applyImportedFilesLocked(ref, files, infoHash), discard);
    } else if (ref.kind !== "movie" && infoHash) {
      try {
        result = await applyImportedFilesLocked(ref, files, infoHash);
      } catch (error) {
        if (!isReplacementError(error)) throw error;
        // Premier refus : il entre dans le budget (409 structuré au moteur, prochaine tentative dans 10 min).
        result = await runReplacementAttempt(infoHash, async () => { throw error; }, discard);
      }
    } else {
      result = await applyImportedFilesLocked(ref, files, infoHash);
    }
    if (result.ok) { takeManualGrab(infoHash); takePendingVersionIntent(infoHash); }
    // Anthologie Plex (Monster) : ranger aussitôt les fichiers là où Plex les
    // attend — voir anthology.ts.
    if (ref.kind !== "movie") {
      const { relocateAnthologyFiles } = await import("@/lib/library/anthology");
      if (await relocateAnthologyFiles(ref.seriesId).catch(() => 0)) refreshLoose("tv");
      if (result.ok) await repairCombinedEpisodesUnderLock(ref.seriesId);
      // A file this import just wrote may still be held by a homonym series
      // (same folder name): it lets go now, not at the next sync. After the
      // lock, since it updates other series too.
      if (result.ok) setTimeout(() => { void import("@/lib/library/sharedEpisodeFiles").then((m) => m.fixSharedEpisodeFiles()).catch(() => 0); }, 0); if (result.ok) setTimeout(() => { void import("@/lib/library/compilationImports").then((m) => m.fixCompilationImports()).catch(() => 0); }, 0);
    }
    return result;
  });
}

/**
 * Un pack (saison, intégrale) importe plusieurs fichiers d'un coup. Entre
 * l'import du moteur et l'application côté bibliothèque, l'un d'eux peut avoir
 * été remplacé par une autre release choisie à la main, ou déjà renommé par
 * une tentative précédente : sa taille sur le disque n'est alors plus celle du
 * torrent. Un seul fichier dans ce cas bloquait tout le pack (« fichier
 * incomplet », 4 tentatives, puis abandon) alors que les autres étaient sains.
 * Ce fichier est écarté, jamais le pack. Un fichier seul reste vérifié tel quel.
 */
async function dropSupersededPackFiles(files: ImportedFile[]): Promise<ImportedFile[]> {
  if (files.length < 2) return files;
  const kept: ImportedFile[] = [];
  for (const file of files) {
    const stat = file.path && file.size > 0 ? await fsp.lstat(pathFor(file.path).resolve(file.path)).catch(() => null) : null;
    if (stat?.isFile() && stat.size !== file.size) {
      console.warn(`[import] fichier écarté du pack, remplacé depuis son import (${path.basename(file.path)} : ${stat.size} octets sur le disque, ${file.size} attendus)`);
      continue;
    }
    kept.push(file);
  }
  return kept;
}

async function applyImportedFilesLocked(ref: LibraryImportRef, files: ImportedFile[], infoHash?: string) {
  // A MANUAL grab (user picked the release themselves — search page, film
  // card, add-version panel) is exempt from the post-import blocklist: the
  // user saw the name with the "forbidden word" and chose it anyway, so the
  // download must still be renamed/moved into the library instead of being
  // quarantined. Only AUTOMATIC grabs keep the blocked-word veto.
  const manualGrab = peekManualGrab(infoHash);
  const blockedTerm = manualGrab ? null : await checkPostImportBlockedWord(infoHash);
  if (blockedTerm) {
    for (const f of files) await deleteQuarantinedFile(f.path);
    const label = revertBlockedImport(ref, infoHash);
    recordDecision({
      refTitle: label,
      releaseTitle: files[0]?.path ? path.basename(files[0].path) : label,
      decision: "rejected",
      reasons: [{ type: "blocked_word", message: `Terme interdit détecté après téléchargement : "${blockedTerm}"` }],
    });
    emitNotification("import_blocked_word", `${label} — téléchargement supprimé (terme interdit "${blockedTerm}" détecté)`, "/library", { title: label, term: blockedTerm });
    return { ok: false as const, error: "blocked_word" };
  }

  if (ref.kind === "movie") {
    const movie = getMovie(ref.movieId);
    if (!movie) return { ok: false as const, error: "movie not found" };
    // Movie grabs have no episode-target matching gate (see _import()'s
    // targetList — null for movies, so every downloaded file passes through
    // untouched), so this is only reachable in a genuinely degenerate case
    // (empty extracted torrent). releaseIfOrphaned doesn't apply to movies —
    // just report failure instead of crashing on an undefined `best`.
    if (files.length === 0) return { ok: false as const, error: "no files" };
    const best = [...files].sort((a, b) => b.size - a.size)[0];
    const newFile = {
      path: best.path,
      diskPath: best.path,
      quality: best.quality ?? "—",
      resolution: best.resolution,
      videoCodec: best.videoCodec,
      audioCodec: best.audioCodec,
      hdr: best.hdr,
      source: best.source,
      size: best.size,
      addedAt: Date.now(),
    };

    // A pending "add" intent (LOT6.2/6.10 — user explicitly chose "Ajouter
    // comme version supplémentaire") never overwrites the primary file. Any
    // other mode (replace/optimize/re-import) is a REPLACEMENT: the old
    // primary file is deleted from disk and the new file is brought back to
    // its final expected name (see finalizeReplacePath) so no " (2)"/" (3)"
    // collision duplicates ever accumulate in Plex.
    const pendingMode = peekPendingVersionIntent(infoHash);
    let finalFile = newFile;
    if (pendingMode !== "add") {
      finalFile = await finalizeReplacePath(movie, newFile, await engineLibraryRoots(), best.stagedFor);
    } else if (best.stagedFor) {
      // Version supplémentaire : le fichier ne remplace rien, il sort du dossier d'attente sous un nom libre « (n) ».
      const settled = await settleStagedAsExtraVersion(best.path, best.stagedFor, await engineLibraryRoots());
      finalFile = { ...newFile, path: settled, diskPath: settled };
    }
    const versioned = pendingMode === "add"
      ? addVersion(movie, finalFile, { versionSource: "indexer", reason: "Version supplémentaire" })
      : setPrimaryFile(movie, finalFile, { versionSource: "indexer", reason: movie.file ? "Mise à niveau qualité" : "Acquisition initiale" });

    updateMovie(movie.id, {
      status: "available",
      activeInfoHash: null,
      file: versioned.file,
      versions: versioned.versions,
      lastImportedInfoHash: infoHash ?? null,
    });
    // TODO_POST_MOTEUR_LECTURE.md item 1 — fire-and-forget, never blocks import.
    probeMovieInBackground(movie.id, versioned.file?.diskPath ?? versioned.file?.path);
    emitNotification("import_movie_available", `${movie.title} est maintenant disponible`, "/library", { title: movie.title });
    logActivity("imported", "system", movie.title, "/library", {
      libraryRef: encodeLibraryRef({ kind: "movie", movieId: movie.id }),
      quality: best.quality ?? undefined,
    });
    logActivityV2({
      kind: "imported",
      media: createMediaRef("movie", movie.id, movie.tmdbId, movie.title, undefined, undefined, undefined, undefined, movie.posterPath),
      actor: "system",
      release: best.quality ? createReleaseRef("", "Importé", "torrent", best.size, best.quality, 0) : undefined,
      import: createImportRef(finalFile.path, best.size, movie.title, best.quality ?? "—"),
    });
    refreshLoose("movie");
    void notifySeerrStatus("movie", movie.tmdbId, "available").catch(() => {});
    return { ok: true as const, updated: "movie", id: movie.id, seedPaths: [{ from: best.path, to: finalFile.path }] };
  }

  const series = getSeries(ref.seriesId);
  if (!series) return { ok: false as const, error: "series not found" };
  if (needsBleachRepair(series)) return { ok: false as const, error: "bleach_repair_required" };

  // Season-part normalization (single-season series only) — see
  // normalizePartFiles. Every branch below works on the normalized list.
  const normalizedFiles = dropSharedRanges(normalizePartFiles(series, validateBleachImportedFiles(series, await dropSupersededPackFiles(files), infoHash)));

  // The association picked at grab time is normally authoritative, but it is
  // still client state: a stale modal or a manually selected S02 result from
  // an S01 search can send the wrong `libraryRef`.  The engine has already
  // parsed the files at this point and therefore knows the fact that matters
  // for both the final folder and the library state.  When *every* imported
  // file explicitly agrees on one other known season, correct the association
  // before touching any episode.  This keeps local availability independent
  // from Plex and, crucially, avoids the old false-success path where S02 was
  // moved to Saison 2 but the callback quietly updated (or released) Saison 1.
  //
  // Do not infer from partial/mixed/season-less packs: those are ambiguous and
  // must keep the requested scope instead of risking a wrong reassignment.
  if (ref.kind === "season" && normalizedFiles.length > 0) {
    const resolvedSeason = resolveImportedSeasonAssociation(
      ref.season,
      normalizedFiles.map((file) => file.season),
      series.seasons.map((season) => season.seasonNumber),
    );
    if (resolvedSeason !== ref.season) {
      console.warn(`[import] association de saison corrigée pour ${series.title}: demandée S${ref.season}, fichiers S${resolvedSeason}`);
      return applyImportedFilesLocked({ kind: "season", seriesId: ref.seriesId, season: resolvedSeason }, files, infoHash);
    }
  }

  const label = ref.kind === "series" ? `${series.title} — intégrale` : `${series.title} — saison ${ref.season}`;
  const mediaLabel = ref.kind === "series" ? `${series.title} — Intégrale` : `${series.title} — Saison ${ref.season}`;
  const code = ref.kind === "episode" ? `${ref.season}x${String(ref.episode).padStart(2, "0")}` : null;

  if (ref.kind === "season") {
    // A file's own parsed season must agree with the season this grab was
    // FOR — without this check, a season pack that turns out to actually
    // contain a different season's episodes (mislabeled release, or a
    // release matched under the wrong season somewhere upstream) would still
    // get filed into ref.season just because the episode numbers happen to
    // line up (e.g. every season starts at episode 1). A season-less file
    // (f.season == null, e.g. a bare "01.mkv" the engine couldn't season-tag)
    // is still accepted — that's a real gap in the filename, not a mismatch.
    const seasonFiles = normalizedFiles.filter((f) => f.season == null || f.season === ref.season);
    // Remplacement des épisodes qui avaient déjà un fichier — voir
    // prepareEpisodeReplacements (suppression de l'ancien + retour au nom final).
    const renamedPaths = await prepareEpisodeReplacements(series, (seasonNumber, episodeNumber) =>
      seasonNumber === ref.season ? fileForEpisode(seasonFiles, episodeNumber) ?? null : null);
    const probedEpisodes: { season: number; episode: number; path: string }[] = [];
    const seasons = (getSeries(series.id) ?? series).seasons.map((season) => {
      if (season.seasonNumber !== ref.season) return season;
      const episodes = season.episodes.map((ep) => {
        const match = fileForEpisode(seasonFiles, ep.episodeNumber);
        if (!match) return releaseIfOrphaned(ep, infoHash);
        const filePath = renamedPaths.get(match.path) ?? match.path;
        probedEpisodes.push({ season: season.seasonNumber, episode: ep.episodeNumber, path: filePath });
        return {
          ...ep,
          status: "available" as const,
          activeInfoHash: null,
          playbackSource: "movviz" as const,
          lastImportedInfoHash: infoHash ?? ep.lastImportedInfoHash,
          file: {
            path: filePath,
            quality: match.quality ?? "—",
            resolution: match.resolution,
            videoCodec: match.videoCodec,
            audioCodec: match.audioCodec,
            hdr: match.hdr,
            source: match.source,
            size: match.size,
            addedAt: firstAddedAt(ep.file, filePath, match.size),
          },
        };
      });
      return { ...season, episodes };
    });
    updateSeries(series.id, { seasons });
    for (const pe of probedEpisodes) probeEpisodeInBackground(series.id, pe.season, pe.episode, pe.path);
    // Zero files means every targeted episode was just released back to
    // "missing" above (releaseIfOrphaned), not made available — none of
    // this "it's ready" signal (notification, activity log, Seerr) applies.
    // Before the caller was allowed to reach this branch with files=[], it
    // was unreachable; now that a zero-match season pack calls in here too
    // (see AbstractBackend.mjs's _import), skip the false "available" signal.
    if (normalizedFiles.length > 0) {
      emitNotification("import_season_available", `${label} est maintenant disponible`, `/title/series/${series.tmdbId}`, { title: series.title, season: ref.season });
      logActivity("imported", "system", label, `/title/series/${series.tmdbId}`, {
        libraryRef: encodeLibraryRef({ kind: "season", seriesId: series.id, season: ref.season }),
        quality: normalizedFiles[0]?.quality ?? undefined,
      });
      logActivityV2({
        kind: "imported",
        media: createMediaRef("series", series.id, series.tmdbId, mediaLabel, ref.season, undefined, undefined, undefined, series.posterPath),
        actor: "system",
        release: normalizedFiles[0]?.quality ? createReleaseRef("", "Importé", "torrent", normalizedFiles[0].size, normalizedFiles[0].quality, 0) : undefined,
      });
      refreshLoose("tv");
      void notifySeerrStatus("series", series.tmdbId, "available").catch(() => {});
    }
    return { ok: true as const, updated: "season", id: series.id, seedPaths: [...renamedPaths].map(([from, to]) => ({ from, to })) };
  }

  if (ref.kind === "series") {
    // Complete-series pack — dispatch each file to its correct episode
    // across multiple seasons. Files without season/episode metadata are
    // skipped (they don't belong to any tracked episode).
    const renamedPaths = await prepareEpisodeReplacements(series, (seasonNumber, episodeNumber) =>
      fileForEpisode(normalizedFiles.filter((f) => f.season === seasonNumber), episodeNumber) ?? null);
    const probedEpisodes: { season: number; episode: number; path: string }[] = [];
    const seasons = (getSeries(series.id) ?? series).seasons.map((season) => {
      const seasonFiles = normalizedFiles.filter((f) => f.season === season.seasonNumber);
      const episodes = season.episodes.map((ep) => {
        const match = fileForEpisode(seasonFiles, ep.episodeNumber);
        if (!match) return releaseIfOrphaned(ep, infoHash);
        const filePath = renamedPaths.get(match.path) ?? match.path;
        probedEpisodes.push({ season: season.seasonNumber, episode: ep.episodeNumber, path: filePath });
        return {
          ...ep,
          status: "available" as const,
          activeInfoHash: null,
          playbackSource: "movviz" as const,
          lastImportedInfoHash: infoHash ?? ep.lastImportedInfoHash,
          file: {
            path: filePath,
            quality: match.quality ?? "—",
            resolution: match.resolution,
            videoCodec: match.videoCodec,
            audioCodec: match.audioCodec,
            hdr: match.hdr,
            source: match.source,
            size: match.size,
            addedAt: firstAddedAt(ep.file, filePath, match.size),
          },
        };
      });
      return { ...season, episodes };
    });
    updateSeries(series.id, { seasons });
    for (const pe of probedEpisodes) probeEpisodeInBackground(series.id, pe.season, pe.episode, pe.path);
    const importedCount = normalizedFiles.filter((f) => f.season != null && f.episode != null).length;
    // Zero matched episodes means every target was just released back to
    // "missing" above (releaseIfOrphaned) — skip the false "available"
    // signal (see the season branch's matching comment).
    if (importedCount > 0) {
      emitNotification("import_series_available", `${series.title} — ${importedCount} épisode(s) importés`, `/title/series/${series.tmdbId}`, { title: series.title });
      logActivity("imported", "system", `${series.title} — intégrale (${importedCount} ép.)`, `/title/series/${series.tmdbId}`, {
        libraryRef: encodeLibraryRef({ kind: "series", seriesId: series.id }),
        quality: normalizedFiles[0]?.quality ?? undefined,
      });
      logActivityV2({
        kind: "imported",
        media: createMediaRef("series", series.id, series.tmdbId, `${series.title} — Intégrale`, undefined, undefined, undefined, undefined, series.posterPath),
        actor: "system",
        release: normalizedFiles[0]?.quality ? createReleaseRef("", "Importé", "torrent", normalizedFiles[0].size, normalizedFiles[0].quality, 0) : undefined,
      });
      refreshLoose("tv");
      void notifySeerrStatus("series", series.tmdbId, "available").catch(() => {});
    }
    return { ok: true as const, updated: "series", id: series.id, imported: importedCount, seedPaths: [...renamedPaths].map(([from, to]) => ({ from, to })) };
  }

  // ref.kind === "episode" — two very different situations land here:
  //
  // 1. A plain single-episode grab: exactly one file, always meant for
  //    ref.episode regardless of what its own filename happens to parse to
  //    (a mislabeled/off-by-one release is still THE release the user or
  //    auto-search picked for this episode — there's no other candidate
  //    episode it could rightfully belong to). Assign it directly and leave
  //    every other episode alone.
  //
  // 2. A season-pack grab targeting several missing episodes at once that
  //    only carries ONE episode in libraryRef, but the engine moved files
  //    for every targeted episode in the same batch — match each file to its
  //    own episode by parsed number, or every episode past the first would
  //    stay stuck "downloading" forever despite already having a file.
  const singleFile = normalizedFiles.length === 1 ? normalizedFiles[0] : null;
  // Same season-consistency guard as the "season" branch above.
  const seasonFiles = normalizedFiles.filter((f) => f.season == null || f.season === ref.season);
  // Sélection manuelle / ré-téléchargement d'un épisode DÉJÀ présent : l'ancien
  // fichier est supprimé et le nouveau reprend le nom final, au lieu de laisser
  // le « (2) » du moteur s'installer à côté (voir prepareEpisodeReplacements).
  const renamedPaths = await prepareEpisodeReplacements(series, (seasonNumber, episodeNumber) => {
    if (seasonNumber !== ref.season) return null;
    if (singleFile) return episodeNumber === ref.episode ? singleFile : null;
    return fileForEpisode(seasonFiles, episodeNumber) ?? null;
  });
  const probedEpisodes: { season: number; episode: number; path: string }[] = [];
  const seasons = (getSeries(series.id) ?? series).seasons.map((season) => {
    if (season.seasonNumber !== ref.season) return season;
    const episodes = season.episodes.map((ep) => {
      if (singleFile) {
        if (ep.episodeNumber !== ref.episode) return releaseIfOrphaned(ep, infoHash);
        const filePath = renamedPaths.get(singleFile.path) ?? singleFile.path;
        probedEpisodes.push({ season: season.seasonNumber, episode: ep.episodeNumber, path: filePath });
        return {
          ...ep,
          status: "available" as const,
          activeInfoHash: null,
          playbackSource: "movviz" as const,
          lastImportedInfoHash: infoHash ?? ep.lastImportedInfoHash,
          file: {
            path: filePath,
            quality: singleFile.quality ?? "—",
            resolution: singleFile.resolution,
            videoCodec: singleFile.videoCodec,
            audioCodec: singleFile.audioCodec,
            hdr: singleFile.hdr,
            source: singleFile.source,
            size: singleFile.size,
            addedAt: firstAddedAt(ep.file, filePath, singleFile.size),
          },
        };
      }
      const match = fileForEpisode(seasonFiles, ep.episodeNumber);
      if (!match) return releaseIfOrphaned(ep, infoHash);
      const filePath = renamedPaths.get(match.path) ?? match.path;
      probedEpisodes.push({ season: season.seasonNumber, episode: ep.episodeNumber, path: filePath });
      return {
        ...ep,
        status: "available" as const,
        activeInfoHash: null,
        playbackSource: "movviz" as const,
        lastImportedInfoHash: infoHash ?? ep.lastImportedInfoHash,
        file: {
          path: filePath,
          quality: match.quality ?? "—",
          resolution: match.resolution,
          videoCodec: match.videoCodec,
          audioCodec: match.audioCodec,
          hdr: match.hdr,
          source: match.source,
          size: match.size,
          addedAt: firstAddedAt(ep.file, filePath, match.size),
        },
      };
    });
    return { ...season, episodes };
  });

  updateSeries(series.id, { seasons });
  for (const pe of probedEpisodes) probeEpisodeInBackground(series.id, pe.season, pe.episode, pe.path);
  // Zero files means every targeted episode was just released back to
  // "missing" above (releaseIfOrphaned) — skip the false "available" signal
  // (see the season branch's matching comment).
  if (normalizedFiles.length > 0) {
    emitNotification("import_episode_available", `${series.title} — ${code} est maintenant disponible`, `/title/series/${series.tmdbId}`, { title: series.title, code: code! });
    logActivity("imported", "system", `${series.title} — ${code}`, `/title/series/${series.tmdbId}`, {
      libraryRef: encodeLibraryRef({ kind: "episode", seriesId: series.id, season: ref.season, episode: ref.episode }),
      quality: normalizedFiles[0]?.quality ?? undefined,
    });
    logActivityV2({
      kind: "imported",
      media: createMediaRef("series", series.id, series.tmdbId, series.title, ref.season, ref.episode, undefined, undefined, series.posterPath),
      actor: "system",
      release: normalizedFiles[0]?.quality ? createReleaseRef("", "Importé", "torrent", normalizedFiles[0].size, normalizedFiles[0].quality, 0) : undefined,
    });
    refreshLoose("tv");
    void notifySeerrStatus("series", series.tmdbId, "available").catch(() => {});
  }
  return { ok: true as const, updated: "episode", id: series.id, seedPaths: [...renamedPaths].map(([from, to]) => ({ from, to })) };
}
