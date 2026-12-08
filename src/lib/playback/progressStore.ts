import path from "node:path";
import { readJsonCached, writeJsonCached } from "@/lib/fsJsonCache";
import { completionBoundaryMs, canComplete, endCreditsLengthMs, estimateCreditsLengthMs, isCredibleEnd, isPlausiblePlaybackAdvance, isSpuriousRestartPosition, ENDED_BOUNDARY_TOLERANCE_MS, MIN_REAL_PLAYBACK_MS, type CompletionBoundarySource } from "./progressPolicy";
import { getPlaybackMarkers } from "./markers/store";
import { setWatchedMovies, setWatchedEpisodes } from "@/lib/plex/watchStore";
import { recordPlaybackCompleted, recordPlaybackStarted, recordPlaybackStopped, syncPlaybackContext } from "@/lib/userContext/ingest";
import { emitPlaybackProgress, emitWatchChanged } from "@/lib/events/watchEvents";
import { resolvePlaybackEpisode } from "./episodeIdentity";
import { PLAYBACK_ACTIVE_HEARTBEAT_MS } from "./sessionFreshness";
import { getSeriesByTmdbId } from "@/lib/library/store";
import { combinedEpisodePeers } from "@/lib/library/combinedEpisodes";
import { detectedCreditsStartMs, scheduleCreditsDetection } from "./creditsDetection";

const CONFIG_DIR = process.env.MOVVIZ_CONFIG_DIR ?? process.env.MOVVIZ_DATA_DIR ?? path.join(process.cwd(), ".movviz-data");
const FILE = path.join(CONFIG_DIR, "playback-progress.json");
const g = globalThis as typeof globalThis & { __movvizPlaybackProgress?: PlaybackProgressStore; __movvizPlaybackSessions?: Map<string, PlaybackSession> };

export interface PlaybackProgress {
  userId: string;
  /** Stable Movviz identity; optional for legacy Plex-only sessions. */
  mediaId?: string;
  ratingKey: string;
  mediaType: "movie" | "episode";
  tmdbId?: number;
  seasonNumber?: number;
  episodeNumber?: number;
  title?: string;
  durationMs: number;
  resumeOffsetMs: number | null;
  actualPlayedMs: number;
  /** Content time really played (position advance while playing, never a
   *  seek) — what the « really watched » share (REAL_WATCH_RATIO) reads. Absent on records
   *  written before it existed: actualPlayedMs stands in. */
  watchedContentMs?: number;
  eligibleForResume: boolean;
  watched: boolean;
  watchedAt: number | null;
  completionBoundaryMs: number | null;
  boundarySource: CompletionBoundarySource;
  lastPositionMs: number;
  lastPlayedAt: number | null;
  updatedAt: number;
  revision: number;
  // Phase 14 du plan de finalisation (2026-09) : le champ `plex:
  // {lastImportedAt, lastExportedAt, pendingAction, lastError}` a été
  // supprimé ici — écrit à chaque completion mais JAMAIS lu nulle part
  // (confirmé par recherche globale), un faux mécanisme de queue en
  // parallèle du vrai outbox durable (user_media_sync_state,
  // watchWrite.ts). §103 du plan : "ne pas laisser un faux mécanisme de
  // queue parallèle".
}

export interface PlaybackSession {
  id: string;
  /** Ouverte par un navigateur (true) ou une application native (false) ; absent sur les anciennes sessions. */
  webClient?: boolean;
  /** Navigateur d’après le user-agent (« Chrome 130 ») ; absent hors navigateur. */
  browser?: string;
  /** Mode de lecture déclaré par le lecteur au dernier battement (« REMUX+tampon », « DIRECT »…) : renseigne la carte des sessions actives quand le moteur serveur n'a plus la session (redémarrage). */
  clientMode?: string;
  /** Hauteur vidéo décodée par le lecteur au dernier battement (pixels). */
  clientHeight?: number;
  userId: string;
  ratingKey: string;
  mediaId?: string;
  startedAt: number;
  lastHeartbeatAt: number;
  lastPositionMs: number;
  lastSequence: number;
  actualPlayedMs: number;
  seekPending: boolean;
  durationMs: number;
  mediaType: "movie" | "episode";
  /** Play/pause state from the most recent heartbeat — set by applyHeartbeat().
   *  Added for the admin "Sessions actives" widget (native-Movviz playback
   *  panel): before this field existed there was no way to tell a genuinely
   *  playing session from a paused-but-not-yet-expired one without it. */
  lastIsPlaying: boolean;
}

interface PlaybackProgressStore {
  version: 1;
  byUser: Record<string, Record<string, PlaybackProgress>>;
  /** Une seule fois par installation : voir backfillMostlyWatchedOnFirstLoad. */
  backfilledQuitWatchedV1?: boolean;
  backfilledEpisodeWatchedV2?: boolean;
  backfilledRealWatchRatioV3?: boolean;
  backfilledPositionOnlyV4?: boolean;
  /** Open player sessions, kept on disk so they survive a server restart. */
  sessions?: Record<string, PlaybackSession>;
}

/** A session silent this long is a player long gone. */
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Player sessions used to live in memory only: every server restart (each
 * automatic update) dropped them, and a player already running kept sending
 * its progress and its « terminé » to a session that no longer existed —
 * answered 404, silently ignored by the Android apps. Nothing was recorded:
 * the position stayed where it was before the restart and a finished title
 * stayed in « Reprendre ». They are now kept in the progress file (the same
 * objects: every persist() writes their latest state) and reloaded at start.
 */
function sessions(): Map<string, PlaybackSession> {
  if (g.__movvizPlaybackSessions) return g.__movvizPlaybackSessions;
  const saved = store().sessions ?? {};
  return (g.__movvizPlaybackSessions = new Map(Object.entries(saved)));
}

function rememberSession(session: PlaybackSession): void {
  const s = store();
  const kept: Record<string, PlaybackSession> = {};
  const now = Date.now();
  for (const [key, value] of Object.entries(s.sessions ?? {})) {
    if (now - value.lastHeartbeatAt <= SESSION_TTL_MS) kept[key] = value;
    else g.__movvizPlaybackSessions?.delete(key);
  }
  kept[session.id] = session;
  s.sessions = kept;
  sessions().set(session.id, session);
}

// Doit rester alignée avec PLAYBACK_QUIT_WATCHED_RATIO (android-tv-nx
// PlayerActivity.kt) : même règle produit ("quitter/passer au suivant
// au-delà de ce seuil = terminé pour l'utilisateur"), demandée le
// 2026-09-22. Dupliquée plutôt que partagée : Kotlin et TypeScript ne
// partagent aucun module.
const BACKFILL_QUIT_WATCHED_RATIO = 0.80;

/** Applique UNE SEULE FOIS, à la première lecture du fichier après cette
 *  mise à jour, la nouvelle règle "quitter au-delà de 80% = vu" à ce qui
 *  était déjà en cours avant elle. Sans ça, toute reprise déjà avancée à ce
 *  moment-là (un film vu à 85% la semaine dernière, jamais quitté depuis
 *  dans les 90% qui déclenchaient l'ancienne règle) restait "en cours" pour
 *  toujours — la nouvelle règle ne s'applique qu'aux lectures FUTURES,
 *  jamais à l'état déjà stocké. Idempotent (marqueur `backfilledQuitWatchedV1`
 *  posé avant tout, y compris quand rien ne correspond) : ne rescane jamais
 *  deux fois le même fichier. */
function backfillMostlyWatchedOnFirstLoad(s: PlaybackProgressStore): void {
  if (s.backfilledQuitWatchedV1) return;
  s.backfilledQuitWatchedV1 = true;
  for (const bucket of Object.values(s.byUser)) {
    for (const p of Object.values(bucket)) {
      if (p.watched || p.tmdbId == null || !p.durationMs || p.resumeOffsetMs == null) continue;
      if (p.resumeOffsetMs / p.durationMs < BACKFILL_QUIT_WATCHED_RATIO) continue;
      markPlaybackWatched(p, "ended");
    }
  }
  writeJsonCached(FILE, s);
}

function store(): PlaybackProgressStore {
  if (g.__movvizPlaybackProgress) return g.__movvizPlaybackProgress;
  const loaded = readJsonCached<PlaybackProgressStore>(FILE, { version: 1, byUser: {} });
  g.__movvizPlaybackProgress = loaded;
  if (!loaded.backfilledEpisodeWatchedV2) {
    loaded.backfilledEpisodeWatchedV2 = true;
    for (const bucket of Object.values(loaded.byUser)) for (const p of Object.values(bucket)) {
      if (p.mediaType !== "episode") continue;
      const missingIdentity = p.seasonNumber == null || p.episodeNumber == null || p.tmdbId == null;
      if (missingIdentity) {
        const found = resolvePlaybackEpisode(p.ratingKey, p.mediaId);
        if (found) {
          p.tmdbId = found.series.tmdbId;
          p.seasonNumber = found.season.seasonNumber;
          p.episodeNumber = found.episode.episodeNumber;
        }
      }
      const boundary = completionBoundaryMs(p.durationMs, [], "episode");
      p.completionBoundaryMs = boundary.boundaryMs;
      p.boundarySource = boundary.source;
      if (missingIdentity && p.watched && p.tmdbId != null && p.seasonNumber != null && p.episodeNumber != null) {
        // Keep the original date: a later manual "unwatched" must win.
        setWatchedEpisodes(p.userId, [{ tmdbId: p.tmdbId, season: p.seasonNumber, episode: p.episodeNumber, watchedAt: p.watchedAt ?? p.updatedAt }], true, p.title ?? "", "movviz_playback");
      } else if (!p.watched && p.resumeOffsetMs != null && reachedCompletion(p, p.resumeOffsetMs)) {
        markPlaybackWatched(p, boundary.source);
      }
    }
    writeJsonCached(FILE, loaded);
  }
  backfillMostlyWatchedOnFirstLoad(loaded);
  if (!loaded.backfilledRealWatchRatioV3) {
    // The 85 % real-playback share (v1.28.124) left episodes stopped in their
    // end credits « not watched ». Re-judge them once with the current share:
    // last known position past the boundary, content really played.
    loaded.backfilledRealWatchRatioV3 = true;
    for (const bucket of Object.values(loaded.byUser)) for (const p of Object.values(bucket)) {
      if (!p.watched && p.tmdbId != null && reachedCompletion(p, p.lastPositionMs)) markPlaybackWatched(p, p.boundarySource);
    }
    writeJsonCached(FILE, loaded);
  }
  if (!loaded.backfilledPositionOnlyV4) {
    // Règle « atteindre le seuil suffit » (v1.28.172) : rattrape UNE fois ce que
    // l'ancienne condition « 40 % réellement vus » ou une session absente avait
    // laissé « non vu ». Prudent : durée plausible, seuil dans la seconde moitié,
    // dernière position entre le seuil et la fin, au moins 5 min réellement
    // jouées. Daté de la dernière lecture : un « non vu » demandé depuis l'emporte.
    loaded.backfilledPositionOnlyV4 = true;
    let fixed = 0;
    for (const bucket of Object.values(loaded.byUser)) for (const p of Object.values(bucket)) {
      if (!isBackfillableMissedWatch(p)) continue;
      markPlaybackWatched(p, p.boundarySource, p.lastPlayedAt ?? p.updatedAt);
      fixed++;
    }
    if (fixed > 0) console.log(`[playback] rattrapage « vu » : ${fixed} lecture(s) corrigée(s)`);
    writeJsonCached(FILE, loaded);
  }
  scheduleCreditsCatchUp(loaded);
  return (g.__movvizPlaybackProgress = loaded);
}
const BACKFILL_MIN_DURATION_MS = { episode: 5 * 60_000, movie: 20 * 60_000 } as const;
const BACKFILL_MIN_PLAYED_MS = 5 * 60_000;
function isBackfillableMissedWatch(p: PlaybackProgress): boolean {
  if (p.watched || p.tmdbId == null || p.lastPlayedAt == null) return false;
  if (p.mediaType === "episode" && (p.seasonNumber == null || p.episodeNumber == null)) return false;
  const boundary = p.completionBoundaryMs;
  if (boundary == null || !p.durationMs || p.durationMs < BACKFILL_MIN_DURATION_MS[p.mediaType]) return false;
  if (boundary < p.durationMs * 0.5) return false;
  if (p.lastPositionMs < boundary || p.lastPositionMs > p.durationMs + 60_000) return false;
  return p.actualPlayedMs >= BACKFILL_MIN_PLAYED_MS;
}

/**
 * Titles that no source describes (no credits marker of their own) get their
 * file analysed once, in the background, so the boundary becomes the real
 * start of the credits instead of « 90 s before the end ». Files only Plex
 * can read are left to the fallback.
 */
function requestCreditsDetection(p: PlaybackProgress): void {
  if (p.boundarySource !== "fallback" && p.boundarySource !== "estimated" && p.boundarySource !== "detected") return;
  if (!(p.durationMs >= 10 * 60_000)) return;
  const ratingKey = p.ratingKey, mediaId = p.mediaId, durationMs = p.durationMs;
  void (async () => {
    const { resolveLocalSource } = await import("./scrubSprites");
    const source = (mediaId ? resolveLocalSource(mediaId) : null) ?? resolveLocalSource(ratingKey);
    if (!source) return;
    const keys = [source.cacheId, ratingKey, ...(mediaId ? [mediaId] : [])];
    await scheduleCreditsDetection({ keys, filePath: source.filePath, durationMs, onDone: () => rejudgeAfterCreditsDetection(keys) });
  })().catch((e) => console.error("[credits] planification :", e));
}

/** A detection moved the boundary: every record of that media takes it, and
 *  a play already stopped past it (in the credits) becomes « watched », dated
 *  of that play — an « unwatched » asked for since still wins. */
export function rejudgeAfterCreditsDetection(keys: readonly string[]): number {
  const wanted = new Set(keys);
  let fixed = 0;
  for (const bucket of Object.values(store().byUser)) for (const p of Object.values(bucket)) {
    if (!wanted.has(p.ratingKey) && !(p.mediaId && wanted.has(p.mediaId))) continue;
    const boundary = boundaryFor(p.ratingKey, p.mediaId, p.durationMs, p.mediaType, p);
    if (boundary.boundaryMs === p.completionBoundaryMs && boundary.source === p.boundarySource) continue;
    p.completionBoundaryMs = boundary.boundaryMs;
    p.boundarySource = boundary.source;
    p.updatedAt = Date.now();
    p.revision++;
    if (isBackfillableMissedWatch(p)) {
      markPlaybackWatched(p, p.boundarySource, p.lastPlayedAt ?? p.updatedAt);
      emitWatchChanged(p.userId);
      fixed++;
    }
  }
  persist();
  if (fixed > 0) console.log(`[credits] ${fixed} lecture(s) arrêtée(s) au générique désormais « vue(s) »`);
  return fixed;
}

const CREDITS_CATCHUP_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
/** Plays stopped near the end before detection existed (or before it ran):
 *  queued once per process start, after a pause so the start stays light. */
function scheduleCreditsCatchUp(s: PlaybackProgressStore): void {
  const timer = setTimeout(() => {
    const now = Date.now();
    for (const bucket of Object.values(s.byUser)) for (const p of Object.values(bucket)) {
      if (p.watched || p.lastPlayedAt == null || now - p.lastPlayedAt > CREDITS_CATCHUP_MAX_AGE_MS) continue;
      if (!p.durationMs || p.lastPositionMs < p.durationMs * 0.75) continue;
      requestCreditsDetection(p);
    }
  }, 120_000);
  timer.unref?.();
}
function persist() { writeJsonCached(FILE, store()); }
function id() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; }
function get(userId: string, ratingKey: string, mediaId?: string): PlaybackProgress | null {
  const bucket = store().byUser[userId] ?? {};
  return (mediaId ? bucket[mediaId] : undefined) ?? bucket[ratingKey] ?? null;
}

/** Credits length the other episodes of the same season agree on. A special
 *  (season 0) only learns from other specials. */
function siblingCreditsEstimateMs(tmdbId: number | undefined, seasonNumber: number | undefined, episodeNumber: number | undefined): number | null {
  if (tmdbId == null || seasonNumber == null || episodeNumber == null) return null;
  const series = getSeriesByTmdbId(tmdbId);
  const season = series?.seasons.find((s) => s.seasonNumber === seasonNumber);
  if (!series || !season) return null;
  const samples: number[] = [];
  for (const e of season.episodes) {
    if (e.episodeNumber === episodeNumber) continue;
    const length = endCreditsLengthMs(getPlaybackMarkers(e.plexRatingKey, `${series.id}:s${e.seasonNumber}e${e.episodeNumber}`));
    if (length != null) samples.push(length);
  }
  return estimateCreditsLengthMs(samples);
}

/** THE completion boundary of a media, for every player and every path. */
function boundaryFor(ratingKey: string, mediaId: string | undefined, durationMs: number, mediaType: "movie" | "episode", ref: { tmdbId?: number; seasonNumber?: number; episodeNumber?: number }) {
  const markers = getPlaybackMarkers(ratingKey, mediaId);
  const estimate = mediaType === "episode" ? siblingCreditsEstimateMs(ref.tmdbId, ref.seasonNumber, ref.episodeNumber) : null;
  return completionBoundaryMs(durationMs, markers, mediaType, estimate, detectedCreditsStartMs(durationMs, mediaId, ratingKey));
}

function watchedContent(p: PlaybackProgress): number { return p.watchedContentMs ?? p.actualPlayedMs; }
function reachedCompletion(p: PlaybackProgress, positionMs: number): boolean {
  return canComplete(positionMs, p.completionBoundaryMs);
}
function ensure(userId: string, ratingKey: string, input: { mediaId?: string; mediaType: "movie" | "episode"; durationMs: number; tmdbId?: number; seasonNumber?: number; episodeNumber?: number; title?: string }): PlaybackProgress {
  if (input.mediaType === "episode" && (input.tmdbId == null || input.seasonNumber == null || input.episodeNumber == null)) {
    const found = resolvePlaybackEpisode(ratingKey, input.mediaId);
    if (found) input = { ...input, tmdbId: found.series.tmdbId, seasonNumber: found.season.seasonNumber, episodeNumber: found.episode.episodeNumber };
  }
  const key = input.mediaId ?? ratingKey;
  const prior = get(userId, ratingKey, input.mediaId);
  const boundary = boundaryFor(ratingKey, input.mediaId, input.durationMs, input.mediaType, input);
  if (prior) {
    // Promote legacy Plex-keyed progress to the canonical Movviz identity as
    // soon as the player provides it. This keeps old resume data usable while
    // ensuring future writes are independent from Plex rating keys.
    if (input.mediaId && prior.mediaId !== input.mediaId) {
      const bucket = store().byUser[userId] ?? {};
      const oldKey = Object.keys(bucket).find((key) => bucket[key] === prior);
      if (oldKey && oldKey !== input.mediaId) {
        delete bucket[oldKey];
        bucket[input.mediaId] = prior;
      }
      prior.mediaId = input.mediaId;
    }
    prior.durationMs = input.durationMs || prior.durationMs;
    prior.mediaType = input.mediaType;
    prior.completionBoundaryMs = boundary.boundaryMs;
    prior.boundarySource = boundary.source;
    if (input.tmdbId != null) prior.tmdbId = input.tmdbId;
    if (input.title) prior.title = input.title;
    if (input.seasonNumber != null) prior.seasonNumber = input.seasonNumber;
    if (input.episodeNumber != null) prior.episodeNumber = input.episodeNumber;
    return prior;
  }
  const now = Date.now();
  const next: PlaybackProgress = { userId, ratingKey, mediaId: input.mediaId, mediaType: input.mediaType, durationMs: input.durationMs, tmdbId: input.tmdbId, seasonNumber: input.seasonNumber, episodeNumber: input.episodeNumber, title: input.title, resumeOffsetMs: null, actualPlayedMs: 0, watchedContentMs: 0, eligibleForResume: false, watched: false, watchedAt: null, completionBoundaryMs: boundary.boundaryMs, boundarySource: boundary.source, lastPositionMs: 0, lastPlayedAt: null, updatedAt: now, revision: 1 };
  (store().byUser[userId] ??= {})[key] = next;
  return next;
}

export function getPlaybackProgress(userId: string, ratingKey: string, mediaId?: string): PlaybackProgress | null { return get(userId, ratingKey, mediaId); }

/** Miroir du point d'écriture UNIQUE watchStore (setWatched*) : le flag
 *  `watched` local ne décide JAMAIS seul (lecture via watchStore), mais il
 *  doit rester cohérent — sinon un "marquer non vu" manuel laisse un
 *  watched=true périmé qui bloque toute reprise fraîche. Miroir pur : ni
 *  ledger ni pendingAction ici (déjà émis par l'écrivain d'origine).
 *  Une seule reprise active par série (§23-24) : les frères sont purgés. */
export function syncProgressWatched(
  userId: string,
  ref: { tmdbId?: number; type: "movie" | "series"; season?: number; episode?: number },
  watched: boolean,
  watchedAt?: number,
): void {
  const bucket = store().byUser[userId];
  if (!bucket) return;
  let changed = false;
  // « Reprendre » or a checkmark shown elsewhere changes: tell the devices.
  // A date-only bump (a Plex re-sync re-affirming a view) is not announced.
  let visible = false;
  for (const p of Object.values(bucket)) {
    if (ref.tmdbId != null && p.tmdbId !== ref.tmdbId) continue;
    if (p.mediaType === "movie" && ref.type !== "movie") continue;
    if (p.mediaType === "episode" && ref.type !== "series") continue;
    if (ref.season != null && p.seasonNumber !== ref.season) continue;
    if (ref.episode != null && p.episodeNumber !== ref.episode) continue;
    if (watched) {
      if (!p.watched || p.resumeOffsetMs != null || p.eligibleForResume || (watchedAt != null && watchedAt > (p.watchedAt ?? 0))) {
        if (!p.watched || p.resumeOffsetMs != null || p.eligibleForResume) visible = true;
        p.watched = true;
        p.watchedAt = Math.max(p.watchedAt ?? 0, watchedAt ?? Date.now());
        p.resumeOffsetMs = null;
        p.eligibleForResume = false;
        p.updatedAt = Date.now();
        p.revision++;
        changed = true;
      }
    } else if (p.watched || p.resumeOffsetMs != null || p.eligibleForResume) {
      // Non vu = on recommence à zéro : ni flag périmé ni reprise fossile.
      visible = true;
      p.watched = false;
      p.watchedAt = null;
      p.resumeOffsetMs = null;
      p.eligibleForResume = false;
      p.actualPlayedMs = 0;
      p.watchedContentMs = 0;
      p.updatedAt = Date.now();
      p.revision++;
      changed = true;
    }
  }
  if (changed) persist();
  if (visible) emitWatchChanged(userId);
}

/** Une seule reprise active par série et par profil (§23-24, §58) : quand un
 *  épisode devient la reprise courante, les autres épisodes de la même série
 *  perdent la leur (leur historique reste, §53). */
function clearSiblingEpisodeResumes(userId: string, tmdbId: number, keepSeason: number, keepEpisode: number): boolean {
  const bucket = store().byUser[userId];
  if (!bucket) return false;
  let changed = false;
  for (const p of Object.values(bucket)) {
    if (p.mediaType !== "episode" || p.tmdbId !== tmdbId) continue;
    if (p.seasonNumber === keepSeason && p.episodeNumber === keepEpisode) continue;
    if (p.resumeOffsetMs != null || p.eligibleForResume) {
      p.resumeOffsetMs = null;
      p.eligibleForResume = false;
      p.updatedAt = Date.now();
      p.revision++;
      changed = true;
    }
  }
  return changed;
}
export function listPlaybackProgress(userId: string): PlaybackProgress[] { return Object.values(store().byUser[userId] ?? {}).filter((p) => !p.watched && p.eligibleForResume && (p.resumeOffsetMs ?? 0) > 0); }
export function listAllPlaybackProgress(userId: string): PlaybackProgress[] { return Object.values(store().byUser[userId] ?? {}); }

/** "Retirer de la liste Reprendre" without marking watched — clears the
 *  resume position so listPlaybackProgress's own filter naturally excludes
 *  it, but leaves `watched` false so a later real play starts fresh instead
 *  of behaving like a rewatch. Mirrors markPlaybackWatched's shape/side
 *  effects but for the opposite intent. Matches by mediaId first (the
 *  canonical Movviz identity once known), falling back to the raw
 *  plexRatingKey — same lookup order ensure()/get() already use. */
export function clearPlaybackProgress(userId: string, ratingKey: string, mediaId?: string): PlaybackProgress | null {
  const p = get(userId, ratingKey, mediaId);
  if (!p) return null;
  p.resumeOffsetMs = null;
  p.eligibleForResume = false;
  p.updatedAt = Date.now();
  p.revision++;
  persist();
  syncPlaybackContext(p, { force: true });
  emitWatchChanged(userId);
  return p;
}

/** « Effacer la lecture » : supprime toutes les positions de reprise et
 *  l'état vu local de CE profil, et ferme ses sessions de lecture ouvertes
 *  (un lecteur encore actif repartirait sinon de l'ancienne position). Les
 *  autres profils ne sont jamais touchés. Retourne le nombre d'entrées. */
export function resetPlaybackForUser(userId: string): number {
  const s = store();
  const cleared = Object.keys(s.byUser[userId] ?? {}).length;
  delete s.byUser[userId];
  const live = sessions();
  for (const [key, session] of [...Object.entries(s.sessions ?? {}), ...live.entries()]) {
    if (session.userId !== userId) continue;
    delete s.sessions?.[key];
    live.delete(key);
  }
  persist();
  emitWatchChanged(userId);
  return cleared;
}

export function openPlaybackSession(userId: string, input: { ratingKey: string; mediaId?: string; mediaType: "movie" | "episode"; durationMs: number; tmdbId?: number; seasonNumber?: number; episodeNumber?: number; title?: string; webClient?: boolean; browser?: string }): { session: PlaybackSession; progress: PlaybackProgress } {
  const progress = ensure(userId, input.ratingKey, input);
  const now = Date.now();
  const session: PlaybackSession = { id: id(), webClient: input.webClient, browser: input.browser, userId, ratingKey: input.ratingKey, mediaId: input.mediaId, startedAt: now, lastHeartbeatAt: now, lastPositionMs: progress.watched ? 0 : (progress.resumeOffsetMs ?? 0), lastSequence: -1, actualPlayedMs: 0, seekPending: false, durationMs: input.durationMs, mediaType: input.mediaType, lastIsPlaying: true };
  rememberSession(session);
  persist();
  recordPlaybackStarted(session.id, progress, now);
  requestCreditsDetection(progress);
  return { session, progress };
}

export function getPlaybackSession(sessionId: string): PlaybackSession | null { return sessions().get(sessionId) ?? null; }

/**
 * Every heartbeat session that has pinged within `freshWindowMs` — i.e.
 * genuinely "active" right now, not just a record that hasn't hit its
 * eventual cleanup yet (there is no TTL sweep on this Map today, so a
 * crashed tab's session would otherwise linger forever). Built for the admin
 * "Sessions actives" widget's native-Movviz panel (see
 * src/app/api/movviz/activity/route.ts) — the only consumer that needs to
 * list sessions across ALL users rather than one user's own progress.
 */
export function listActiveHeartbeatSessions(freshWindowMs = PLAYBACK_ACTIVE_HEARTBEAT_MS): PlaybackSession[] {
  const now = Date.now();
  return [...sessions().values()].filter((s) => now - s.lastHeartbeatAt <= freshWindowMs);
}

/**
 * The player learns the authoritative Plex duration while opening its stream.
 * A fragmented MP4 only exposes the few seconds buffered by the browser, so
 * keep the session and durable progress record on that authoritative value
 * before the first heartbeat can decide a resume/completion boundary.
 */
export function updatePlaybackDuration(sessionId: string, durationMs: number): PlaybackProgress | null {
  const session = getPlaybackSession(sessionId);
  if (!session || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  const progress = get(session.userId, session.ratingKey, session.mediaId);
  if (!progress) return null;
  const normalized = Math.round(durationMs);
  const boundary = boundaryFor(session.ratingKey, session.mediaId, normalized, progress.mediaType, progress);
  session.durationMs = normalized;
  progress.durationMs = normalized;
  progress.completionBoundaryMs = boundary.boundaryMs;
  progress.boundarySource = boundary.source;
  progress.updatedAt = Date.now();
  progress.revision++;
  persist();
  syncPlaybackContext(progress, { force: true });
  requestCreditsDetection(progress);
  return progress;
}

export function applyHeartbeat(sessionId: string, input: { sequence: number; positionMs: number; isPlaying: boolean; playbackRate?: number; nowMs?: number; clientMode?: string; clientHeight?: number }): PlaybackProgress {
  const session = getPlaybackSession(sessionId); if (!session) throw new Error("session_not_found");
  if (input.clientMode) session.clientMode = input.clientMode;
  if (input.clientHeight) session.clientHeight = input.clientHeight;
  if (input.sequence <= session.lastSequence) return get(session.userId, session.ratingKey, session.mediaId)!;
  const now = input.nowMs ?? Date.now(); const elapsed = Math.max(0, now - session.lastHeartbeatAt);
  const plausible = isPlausiblePlaybackAdvance(session.lastPositionMs, input.positionMs, elapsed, input.playbackRate ?? 1);
  const p0 = get(session.userId, session.ratingKey, session.mediaId)!;
  if (!p0.watched && isSpuriousRestartPosition({ positionMs: input.positionMs, resumeOffsetMs: p0.resumeOffsetMs, sessionPlayedMs: session.actualPlayedMs, previousSessionPositionMs: session.lastPositionMs })) {
    // An emptied <video> reporting 0 (stream lost, engine restarting): not
    // a position. Keep the session's last real one so the stop that
    // follows is judged against it too.
    session.lastSequence = input.sequence; session.lastHeartbeatAt = now;
    return p0;
  }
  const realPlayback = input.isPlaying && !session.seekPending && plausible;
  // Content really played since the last beat: the position advance, never a jump.
  const advancedMs = realPlayback ? Math.max(0, input.positionMs - session.lastPositionMs) : 0;
  if (realPlayback) session.actualPlayedMs += Math.min(elapsed, 30_000);
  // A player that does not report its seeks still shows them as a jump.
  session.seekPending = false; session.lastSequence = input.sequence; session.lastHeartbeatAt = now; session.lastPositionMs = Math.max(0, input.positionMs); session.lastIsPlaying = input.isPlaying;
   const p = get(session.userId, session.ratingKey, session.mediaId)!; p.actualPlayedMs += input.isPlaying && plausible ? Math.min(elapsed, 30_000) : 0; p.watchedContentMs = watchedContent(p) + advancedMs; p.lastPositionMs = session.lastPositionMs; p.lastPlayedAt = now; p.updatedAt = now; p.revision++;
   if (!p.watched && p.actualPlayedMs >= MIN_REAL_PLAYBACK_MS) {
      p.eligibleForResume = true;
      if (p.lastPositionMs < (p.completionBoundaryMs ?? Number.MAX_SAFE_INTEGER)) {
        p.resumeOffsetMs = p.lastPositionMs;
        if (p.mediaType === "episode" && p.tmdbId != null && p.seasonNumber != null && p.episodeNumber != null) {
          clearSiblingEpisodeResumes(p.userId, p.tmdbId, p.seasonNumber, p.episodeNumber);
        }
      }
   }
  if (!p.watched && reachedCompletion(p, p.lastPositionMs)) markPlaybackWatched(p, p.boundarySource);
  persist();
  syncPlaybackContext(p);
  // Reprendre on the other devices follows the playing position.
  if (p.eligibleForResume || p.watched) emitPlaybackProgress(p.userId);
  return p;
}

export function applySeek(sessionId: string, positionMs: number): PlaybackProgress {
  const session = getPlaybackSession(sessionId); if (!session) throw new Error("session_not_found");
  session.seekPending = true; session.lastPositionMs = Math.max(0, positionMs); session.lastHeartbeatAt = Date.now();
  const p = get(session.userId, session.ratingKey, session.mediaId)!;
  p.lastPositionMs = session.lastPositionMs; p.updatedAt = Date.now(); p.revision++; persist(); syncPlaybackContext(p); return p;
}

export function applyMarkerSkip(sessionId: string, positionMs: number, markerType: string): PlaybackProgress {
  const session = getPlaybackSession(sessionId); if (!session) throw new Error("session_not_found");
  const p = applySeek(sessionId, positionMs);
  // « Passer le générique » is an explicit « I am done »: film or episode.
  if (markerType === "credits") { if (!p.watched) markPlaybackWatched(p, "explicit"); }
  persist(); return p;
}

/** [at] : date réelle de la lecture, pour un rattrapage — un « non vu » demandé depuis par l'utilisateur, plus récent, l'emporte alors. */
export function markPlaybackWatched(p: PlaybackProgress, source: CompletionBoundarySource = "ended", at?: number): PlaybackProgress {
  if (p.watched) return p;
  p.watched = true; p.watchedAt = at ?? Date.now(); p.resumeOffsetMs = null; p.eligibleForResume = false; p.boundarySource = source; p.updatedAt = Date.now(); p.revision++;
  if (p.mediaType === "movie" && p.tmdbId != null) setWatchedMovies(p.userId, [p.tmdbId], true, p.title ?? "", at, "movviz_playback");
  if (p.mediaType === "episode" && p.tmdbId != null && p.seasonNumber != null && p.episodeNumber != null) {
    const series = getSeriesByTmdbId(p.tmdbId);
    const episodeNumbers = series ? combinedEpisodePeers(series, p.seasonNumber, p.episodeNumber) : [p.episodeNumber];
    setWatchedEpisodes(p.userId, episodeNumbers.map((episode) => ({ tmdbId: p.tmdbId!, season: p.seasonNumber!, episode, watchedAt: at })), true, p.title ?? "", "movviz_playback");
    if (episodeNumbers.length > 1) {
      // store() can call markPlaybackWatched during its one-time backfill;
      // reading the already-loaded global avoids re-entering that load.
      for (const progress of Object.values(g.__movvizPlaybackProgress?.byUser[p.userId] ?? {})) {
        if (progress === p || progress.mediaType !== "episode" || progress.tmdbId !== p.tmdbId || progress.seasonNumber !== p.seasonNumber || !episodeNumbers.includes(progress.episodeNumber ?? -1)) continue;
        progress.watched = true;
        progress.watchedAt = p.watchedAt;
        progress.resumeOffsetMs = null;
        progress.eligibleForResume = false;
        progress.updatedAt = p.updatedAt;
        progress.revision++;
      }
    }
  }
  recordPlaybackCompleted(p);
  return p;
}
/** Explicit player actions that mean « this one is finished ». */
export type PlaybackExplicitReason = "next_episode";
export function isExplicitReason(value: unknown): value is PlaybackExplicitReason { return value === "next_episode"; }

export function completePlayback(sessionId: string, reason?: PlaybackExplicitReason): PlaybackProgress {
  const s = getPlaybackSession(sessionId); if (!s) throw new Error("session_not_found");
  const p = get(s.userId, s.ratingKey, s.mediaId)!;
  if (reason === "next_episode") { markPlaybackWatched(p, "explicit"); persist(); return p; }
  if (!p.watched && !isCredibleEnd(s.lastPositionMs, p.completionBoundaryMs)) {
    console.log(`[playback] fin reçue à ${Math.round(s.lastPositionMs / 1000)}s, loin de la fin (${Math.round((p.completionBoundaryMs ?? 0) / 1000)}s) — non marqué vu`);
    return p;
  }
  markPlaybackWatched(p); persist(); return p;
}
export function stopPlayback(sessionId: string, positionMs?: number, reason?: PlaybackExplicitReason): PlaybackProgress {
  const s = getPlaybackSession(sessionId); if (!s) throw new Error("session_not_found");
  const p = get(s.userId, s.ratingKey, s.mediaId)!;
  let completedHere = false;
  if (reason === "next_episode" && !p.watched) { markPlaybackWatched(p, "explicit"); completedHere = true; }
  const position = positionMs != null && Number.isFinite(positionMs) ? Math.max(0, positionMs) : null;
  if (!p.watched && position != null && isSpuriousRestartPosition({ positionMs: position, resumeOffsetMs: p.resumeOffsetMs, sessionPlayedMs: s.actualPlayedMs, previousSessionPositionMs: s.lastPositionMs })) {
    console.log(`[playback] arrêt à ${Math.round(position / 1000)}s ignoré — la reprise reste à ${Math.round((p.resumeOffsetMs ?? 0) / 1000)}s`);
  } else if (!p.watched && position != null) {
    p.lastPositionMs = position;
    // Closing the player does not necessarily leave time for the next
    // 10-second heartbeat. Apply the same completion rule here, so stopping
    // in end credits cannot leave a stale resume entry behind.
    if (reachedCompletion(p, position)) {
      markPlaybackWatched(p, p.boundarySource);
      completedHere = true;
    } else if (p.eligibleForResume && position < (p.completionBoundaryMs ?? Number.MAX_SAFE_INTEGER)) {
      p.resumeOffsetMs = position;
      if (p.mediaType === "episode" && p.tmdbId != null && p.seasonNumber != null && p.episodeNumber != null) {
        clearSiblingEpisodeResumes(p.userId, p.tmdbId, p.seasonNumber, p.episodeNumber);
      }
    }
  }
  if (!completedHere) { p.updatedAt = Date.now(); p.revision++; }
  recordPlaybackStopped(sessionId, p, Date.now(), {
    playedMs: Math.max(0, Math.round(s.actualPlayedMs)),
    startedAt: s.startedAt,
    web: s.webClient ?? null,
    browser: s.browser ?? null,
    mode: s.clientMode?.split("+")[0] ?? null,
    height: s.clientHeight ?? null,
  });
  sessions().delete(sessionId); delete store().sessions?.[sessionId]; persist(); emitWatchChanged(p.userId); return p;
}
