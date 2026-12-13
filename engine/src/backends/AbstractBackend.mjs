import path from "node:path";
import fs from "node:fs";
import fsp from "node:fs/promises";
import { ensureDir, movePath, linkOrCopy } from "../store.mjs";
import {
  loadNamingTemplates,
  parseRelease,
  buildContext,
  renderSegment,
  splitPlexIdHint,
  VIDEO_EXT_RE,
  isAppleDouble,
  stripTechnicalNumbers,
  isEpisodeRangeCompilation,
  looseEpisodeNumbers,
  isForeignFranchiseFile,
} from "../naming.mjs";
import { WEB_CALLBACK_URL, ENGINE_TOKEN, TORRENT_CACHE_DIR } from "../config.mjs";
import { fankaiPartNumber, targetsLookLikeFanVersion } from "../fankaiNames.mjs";
import { kaamelottLongEpisode } from "../kaamelottLongCut.mjs";
import { ManualSeed, cacheMetainfo, retainMetainfo, torrentPath } from "../manualSeed.mjs";
import { validateEpisodeTargets, resolveEpisodePlacement, ensurePresentationFolder } from "../episodePlacement.mjs";
import { assignFilesByTitle } from "../episodeTitleMatch.mjs";

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

// Metadata/scene-tag extras a release can ship alongside the actual video —
// never meaningful as an import target on their own (see _import below).
const JUNK_EXT_RE = /\.(nfo|txt|url|torrent|tmp|sfv|md5|jpg|jpeg|png|gif|db)$/i;

/** Below 20 bytes/s for 2 minutes is stalled, even with connected peers. */
const STALL_MS = 120_000;

/** Délai avant de renotifier la bibliothèque : 15 s, puis ×2 à chaque échec, plafonné à 15 min. */
export function notifyRetryDelayMs(failures) {
  return Math.min(15 * 60_000, 15_000 * 2 ** Math.min(Math.max(0, failures | 0), 6));
}
const MIN_ACTIVE_BYTES_PER_SECOND = 20;

/** Import échoué : nouvel essai de plus en plus espacé (30 s, 2 min, 8 min, 32 min, puis toutes les 2 h),
 *  jamais d'abandon définitif. Un téléchargement terminé finit toujours par s'importer, ou par être adopté
 *  si la bibliothèque a déjà ses fichiers (voir _adoptLibraryImport). */
export function importRetryDelayMs(failures) {
  const n = Math.max(1, failures | 0);
  return Math.min(2 * 60 * 60_000, 30_000 * 4 ** Math.min(n - 1, 6));
}
/** Délai minimal entre deux demandes d'adoption à la bibliothèque pour un même torrent. */
const ADOPT_RETRY_MS = 10 * 60_000;

function fmtSize(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0) + " " + units[i];
}

function episodeTargetsOf(options) {
  return options.episodeTargets ?? (options.episodeTarget ? [options.episodeTarget] : []);
}

async function avoidCollision(dest) {
  let candidate = dest;
  let attempt = 2;
  const ext = path.extname(dest);
  const base = dest.slice(0, dest.length - ext.length);
  while (await fsp.access(candidate).then(() => true).catch(() => false)) {
    candidate = `${base} (${attempt})${ext}`;
    attempt += 1;
  }
  return candidate;
}

/** Dossier d'attente : `<completedPath>/.movviz-incoming/<infoHash>/…` (même volume que la bibliothèque). */
export const INCOMING_DIR_NAME = ".movviz-incoming";
/** Un fichier d'attente jamais réclamé est purgé après ce délai (marge très large devant les 30 min de réessais). */
export const INCOMING_GRACE_MS = 24 * 3600_000;
/** Plafond absolu, même si le moteur croit encore l'import en attente. */
export const INCOMING_MAX_AGE_MS = 30 * 24 * 3600_000;

/**
 * Emplacement d'arrivée d'un fichier importé. Nom final libre → il y va
 * directement. Nom final occupé (remplacement, nouveau téléchargement d'un
 * épisode déjà présent) → le fichier attend dans le dossier d'attente, hors de
 * la bibliothèque, et `stagedFor` donne le nom final que la bibliothèque lui
 * rendra une fois le remplacement validé. Plus de « Nom (2).mkv » à côté de
 * l'ancien : s'il n'est jamais validé, il ne pollue pas les dossiers de Plex.
 * `stage: false` garde l'ancien comportement (suffixe « (n) »).
 */
export async function placeOrStage(canonical, { completedPath, infoHash, stage }) {
  if (!stage) return { dest: await avoidCollision(canonical) };
  const taken = await fsp.access(canonical).then(() => true).catch(() => false);
  if (!taken) return { dest: canonical };
  const rel = path.relative(completedPath, canonical);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || !infoHash) return { dest: await avoidCollision(canonical) };
  const staged = await avoidCollision(path.join(completedPath, INCOMING_DIR_NAME, infoHash, rel));
  return { dest: staged, stagedFor: canonical };
}

async function listFiles(dir) {
  const out = [];
  const entries = await fsp.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(full)));
    else out.push(full);
  }
  return out;
}

async function pruneEmptyDirs(dir, stopAt) {
  const entries = await fsp.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) if (e.isDirectory()) await pruneEmptyDirs(path.join(dir, e.name), stopAt);
  if (dir !== stopAt) await fsp.rmdir(dir).catch(() => {});
}

/**
 * Shared WebTorrent download/import/queue/naming logic. Subclasses implement the
 * `_client*` abstract methods for transport-specific operations.
 */
/**
 * Supprime les liens symboliques cassés aux emplacements où un torrent va
 * écrire. Après un import avec seed, _swapForSymlink remplace le fichier du
 * dossier de téléchargement par un lien vers la bibliothèque ; si le fichier de
 * la bibliothèque est supprimé ensuite, le lien pointe dans le vide et
 * retélécharger la même release échouait aussitôt (open avec O_CREAT sur un lien
 * dont le dossier cible n'existe plus → ENOENT, torrent détruit). Synchrone :
 * appelé à la réception des métadonnées, avant toute écriture de pièce. Ne touche
 * jamais un lien valide ni un fichier réel, ni rien hors de `root`.
 */
export function removeDanglingSymlinks(root, relativePaths) {
  const base = path.resolve(root);
  let removed = 0;
  for (const rel of relativePaths) {
    if (!rel) continue;
    const target = path.resolve(base, rel);
    if (target === base || !target.startsWith(base + path.sep)) continue;
    let st;
    try { st = fs.lstatSync(target); } catch { continue; }
    if (!st.isSymbolicLink()) continue;
    try { fs.statSync(target); continue; } catch { /* cible absente : lien cassé */ }
    try { fs.unlinkSync(target); removed++; } catch { /* laissé tel quel */ }
  }
  return removed;
}

/** Le ou les fichiers d'un import passé sont-ils toujours sur disque, à la
 *  bonne taille ? Un chemin inconnu compte comme absent. Exporté pour les tests. */
export async function importedFilesStillPresent(hist) {
  const files = Array.isArray(hist?.movedFiles) && hist.movedFiles.length > 0
    ? hist.movedFiles.map((f) => ({ path: f?.path, size: Number(f?.size) || 0 }))
    : hist?.movedTo ? [{ path: hist.movedTo, size: Number(hist.size) || 0 }] : [];
  if (files.length === 0 || files.some((f) => !f.path)) return false;
  for (const f of files) {
    const st = await fsp.stat(f.path).catch(() => null);
    if (!st) return false;
    if (st.isFile() && f.size > 0 && st.size !== f.size) return false;
  }
  return true;
}

export class AbstractBackend {
  constructor(cfg, { onChange, emitActivity, onFolderRecovered } = {}) {
    this.onFolderRecovered = onFolderRecovered ?? (() => {});
    this.cfg = cfg;
    this.onChange = onChange ?? (() => {});
    this.emitActivity = emitActivity ?? (() => {});
    this.meta = new Map();
    this.importedHistory = new Map();
    this.fankaiAdds = new Map();
    this.client = null;
    this.folderError = null;
    this.manualSeed = new ManualSeed(cfg, () => this._manualSeedClient(), () => this.onChange());
    this.cfg.logTag = "stable";
  }

  // ─── Abstract methods (override in subclass) ──────────────────────────────
  /** Create the underlying torrent client. Must set `this.client`. */
  async _clientCreate() { throw new Error("_clientCreate not implemented"); }
  async _clientDestroy() { throw new Error("_clientDestroy not implemented"); }
  async _clientAdd(torrentId, opts) { throw new Error("_clientAdd not implemented"); }
  async _clientRemove(infoHash, deleteData) { throw new Error("_clientRemove not implemented"); }
  async _clientPause(infoHash) { throw new Error("_clientPause not implemented"); }
  async _clientResume(infoHash) { throw new Error("_clientResume not implemented"); }
  async _dropCachedTorrentFile(infoHash) {
    if (/^[a-f0-9]{40}$/i.test(infoHash)) await fsp.unlink(path.join(TORRENT_CACHE_DIR, `${infoHash.toLowerCase()}.torrent`)).catch(() => {});
  }
  _clientList() { throw new Error("_clientList not implemented"); }
  _clientGet(infoHash) { throw new Error("_clientGet not implemented"); }
  /** Return snapshot: { infoHash, name, length, files: [{name,path,length,selected}], magnetURI } */
  _clientSnapshot(infoHash) { throw new Error("_clientSnapshot not implemented"); }
  /** Wire done/error/download/ready events on a newly added torrent handle. Called after meta is set. */
  _clientWireEvents(handle, infoHash) { throw new Error("_clientWireEvents not implemented"); }
  _clientSetSequential(infoHash, on) { return false; }
  _clientSetFilePriorities(infoHash, priorities) { return false; }
  _clientSetPriority(infoHash, priority) {}
  _clientSelectFiles(handle, matchSet) {}
  /** How many ms to wait between polling for progress (0 = event-driven like WT) */
  get _clientPollIntervalMs() { return 0; }
  /** Called every poll tick — for backends that need to sync state from an external process. */
  async _clientPoll() {}

  // ─── Init ────────────────────────────────────────────────────────────────

  async init() {
    this.folderError = null;
    try {
      await ensureDir(this.cfg.downloadPath);
      await ensureDir(this.cfg.completedPath);
    } catch (e) {
      this.folderError = e.message;
      console.error(
        `[engine:${this.cfg.id}][${this.cfg.logTag}] folder unavailable (${e.message}) — downloads blocked until the folders are fixed in Settings`
      );
      this._watchFolderRecovery();
    }
    await this._clientCreate().catch((e) => {
      console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] client init failed (${e.message}) — instance offline until restart`);
      this.client = null;
    });
    this._applyThrottle?.();
    const pi = this._clientPollIntervalMs;
    if (pi > 0) {
      this._pollTimer = setInterval(() => this._clientPoll().catch(() => {}), pi);
    }
    // Purge planifiée du dossier d'attente : 2 min après le démarrage (l'état est alors rechargé), puis toutes les 6 h.
    const sweep = () => { if (!this._shuttingDown) this.sweepIncoming().catch((e) => console.error(`[engine:${this.cfg.id}] purge du dossier d'attente : ${e.message}`)); };
    this._sweepFirst = setTimeout(sweep, 120_000);
    this._sweepTimer = setInterval(sweep, 6 * 3600_000);
    this._sweepFirst.unref?.();
    this._sweepTimer.unref?.();
  }

  /**
   * An external disk mounts a few seconds AFTER the login session starts the
   * service (macOS LaunchAgent), and a NAS share can come back after a
   * reboot: retry until the folders exist instead of staying blocked until
   * the next engine restart, then hand the torrents held back at startup
   * to the engine again.
   */
  _watchFolderRecovery() {
    clearInterval(this._folderRetryTimer);
    this._folderRetryTimer = setInterval(async () => {
      if (this._shuttingDown) return clearInterval(this._folderRetryTimer);
      try {
        await fsp.access(this.cfg.downloadPath);
        await fsp.access(this.cfg.completedPath);
      } catch {
        try {
          await ensureDir(this.cfg.downloadPath);
          await ensureDir(this.cfg.completedPath);
        } catch { return; }
      }
      clearInterval(this._folderRetryTimer);
      this.folderError = null;
      console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] download folders available again — resuming`);
      this.onFolderRecovered(this.cfg.id);
    }, 15_000);
    this._folderRetryTimer.unref?.();
  }

  async destroy() {
    this._shuttingDown = true;
    clearInterval(this._folderRetryTimer);
    clearInterval(this._pollTimer);
    clearTimeout(this._sweepFirst);
    clearInterval(this._sweepTimer);
    await this.manualSeed.destroy();
    await this._seedClientPromise?.catch(() => {});
    if (this._seedClient && !this._seedClient.destroyed) await new Promise((resolve) => this._seedClient.destroy(resolve));
    await this._clientDestroy();
  }

  async _manualSeedClient() {
    // All download clients share the same read-only manual-seed transport.
    // Native clients cannot safely resume after their original files were moved.
    if (!this._seedClientPromise) this._seedClientPromise = (async () => {
      const { default: WebTorrent } = await import("webtorrent");
      if (this._shuttingDown) throw new Error("seed_client_stopped");
      this._seedClient = new WebTorrent({ torrentPort: 0, utp: false, dht: this.cfg.dht !== false, tracker: { wrtc: false }, maxConns: this.cfg.maxPeers ?? 55, natUpnp: false, natPmp: false });
      this._seedClient.on("error", () => {});
      this._seedClient.throttleUpload((this.cfg.uploadLimitKbps || 0) * 1024 || -1);
      return this._seedClient;
    })().catch((error) => { this._seedClientPromise = null; throw error; });
    return this._seedClientPromise;
  }

  // ─── Lookup ──────────────────────────────────────────────────────────────

  _get(infoHash) {
    return this._clientGet(infoHash);
  }

  // ─── Adding ──────────────────────────────────────────────────────────────

  async add(torrentId, opts = {}) {
    const targets = episodeTargetsOf(opts);
    validateEpisodeTargets(targets);
    if (this.folderError) {
      throw new Error(`download folder unavailable: ${this.folderError}`);
    }
    // Extract the stable identity before add() to detect duplicates early.
    if (!opts.infoHash && typeof torrentId === "string") {
      const m = torrentId.match(/[?&]xt=urn:btih:([a-f0-9]{32,64})/i);
      if (m) opts = { ...opts, infoHash: m[1].toLowerCase() };
    }
    if (targetsLookLikeFanVersion(targets)) {
      // A .torrent supplied by an indexer has no hash in the HTTP payload.
      // Resolve it before looking up imports, just as for a magnet.
      const { default: parseTorrent } = await import("parse-torrent");
      const parsed = await parseTorrent(torrentId).catch(() => null);
      const infoHash = parsed?.infoHash ?? opts.infoHash;
      if (infoHash) {
        const preceding = this.fankaiAdds.get(infoHash);
        const add = (preceding?.catch(() => {}) ?? Promise.resolve()).then(() =>
          this._addTorrent(torrentId, { ...opts, infoHash }, parsed ?? {}, parseTorrent)
        );
        this.fankaiAdds.set(infoHash, add);
        try {
          return await add;
        } finally {
          if (this.fankaiAdds.get(infoHash) === add) this.fankaiAdds.delete(infoHash);
        }
      }
    }
    return this._addTorrent(torrentId, opts);
  }

  async _addTorrent(torrentId, opts, fanMetainfo, parseTorrent) {
    let previousFanKaiFiles = opts.previousFanKaiFiles;
    if (opts.infoHash) {
      const existing = this._get(opts.infoHash);
      const hist = this.importedHistory.get(opts.infoHash);
      const meta = hist && this.meta.get(opts.infoHash);
      const sameSeries = hist?.libraryRef?.split(":")[1] === opts.libraryRef?.split(":")[1];
      if (fanMetainfo && hist?.movedFiles?.length && opts.libraryRef && sameSeries &&
          !hist.replacementFailure && hist.notifiedLibrary !== false &&
          (!existing || (meta?.completed && !meta.processing && meta.notifiedLibrary))) {
        const retry = await this._planFanKaiRetry(opts, hist, existing?.files, fanMetainfo, parseTorrent);
        if (!retry) return existing ? this.summary(existing) : this.importedSummary(hist);
        if (existing && !(await this._clientRemove(opts.infoHash, false))) return this.summary(existing);
        opts = { ...opts, episodeTarget: undefined, episodeTargets: retry.targets };
        previousFanKaiFiles = retry.previousFiles;
      } else if (existing) {
        return this.summary(existing);
      } else if (hist) {
        // Même release déjà importée : on ne la retélécharge que si le fichier
        // importé n'est plus là (supprimé, ou remplacé par une autre version au
        // même chemin). Sans ça, regrabber une release dont le fichier a été
        // supprimé renvoyait « déjà importé » sans rien télécharger, et le
        // titre restait « en téléchargement » sans torrent.
        if (await importedFilesStillPresent(hist)) return this.importedSummary(hist);
        console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] historique périmé pour ${opts.infoHash} (fichier importé absent) — nouveau téléchargement`);
        this.importedHistory.delete(opts.infoHash);
        this.onChange();
      }
    }

    const handle = await this._clientAdd(torrentId, opts);
    if (Buffer.isBuffer(torrentId)) await cacheMetainfo(handle.infoHash, torrentId).catch(() => {});

    this.meta.set(handle.infoHash, {
      addedAt: opts.addedAt ?? Date.now(),
      completedAt: null,
      userPaused: !!opts.paused,
      queued: false,
      stalled: !!opts.stalled,
      stalledAt: opts.stalledAt ?? null,
      dequeuedAt: opts.dequeuedAt ?? null,
      lastActivityAt: null,
      lastActivitySampleAt: null,
      lastDownloaded: 0,
      priority: opts.priority ?? "medium",
      sequential: !!opts.sequential,
      completed: false,
      finishing: false,
      seeding: false,
      magnetURI: handle.magnetURI ?? (typeof torrentId === "string" && torrentId.startsWith("magnet:") ? torrentId : null),
      movedTo: null,
      libraryRef: opts.libraryRef ?? null,
      title: opts.title ?? null,
      year: opts.year ?? null,
      episodeTarget: opts.episodeTarget ?? null,
      episodeTargets: opts.episodeTargets ?? null,
      ...(previousFanKaiFiles?.length ? { previousFanKaiFiles } : {}),
      rejectMissingSeriesPack: opts.rejectMissingSeriesPack === true && opts.libraryRef?.startsWith("series:"),
      autoPackReleaseTitle: opts.autoPackReleaseTitle ?? null,
      selectedFileIndices: null,
    });

    this._clientWireEvents(handle, handle.infoHash);

    if (opts.paused) Promise.resolve(this._clientPause(handle.infoHash)).catch(() => {});
    if (opts.sequential) this._clientSetSequential(handle.infoHash, true);

    this._selectEpisodeFiles(handle, this.meta.get(handle.infoHash));
    this.reconcileQueue();
    this.onChange();

    console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] + ${handle.name ?? handle.infoHash} (${fmtSize(handle.length ?? 0)})`);

    const releaseInfo = parseRelease(handle.name ?? "");
    this.emitActivity("grabbed", {
      media: {
        id: opts.libraryRef?.split(":")[1] ?? handle.infoHash,
        title: opts.title ?? handle.name ?? "Inconnu",
        type: this.cfg.category,
        href: opts.libraryRef
          ? `/title/${this.cfg.category}/${opts.year ? "?year=" + opts.year : ""}`
          : "#",
      },
      release: {
        indexer: "Indexeur inconnu",
        releaseTitle: handle.name ?? "Release inconnue",
        protocol: "torrent",
        size: handle.length ?? 0,
        quality: releaseInfo.quality ?? releaseInfo.resolution ?? "Inconnue",
        score: 0,
        seeders: handle.numPeers ?? 0,
        leechers: 0,
        customFormats: [],
      },
      download: {
        client: this.constructor.name.replace("Backend", ""),
        infoHash: handle.infoHash ?? "",
        progress: 0,
        downloadSpeed: 0,
        uploadSpeed: 0,
        eta: 0,
        ratio: 0,
        peers: handle.numPeers ?? 0,
        state: "downloading",
      },
      metadata: {
        libraryRef: opts.libraryRef ?? undefined,
        year: opts.year ?? undefined,
      },
    });

    return this.summary(handle);
  }

  async _planFanKaiRetry(opts, hist, liveFiles, metainfo, parseTorrent) {
    const cached = async () => {
      const bytes = await fsp.readFile(path.join(TORRENT_CACHE_DIR, `${opts.infoHash}.torrent`)).catch(() => null);
      const parsed = bytes && await parseTorrent(bytes).catch(() => null);
      return parsed?.infoHash === opts.infoHash ? parsed.files : null;
    };
    const files = metainfo.files ?? (liveFiles?.length ? liveFiles : await cached());
    if (!files?.length) return null;
    const existing = await Promise.all(hist.movedFiles.map(async (file) =>
      await importedFilesStillPresent({ movedFiles: [file] }) ? file : null
    ));
    const previousFiles = existing.filter(Boolean);
    const importedPaths = new Set(previousFiles.map((file) => torrentPath(file.originalPath)).filter(Boolean));
    const requested = episodeTargetsOf(opts);
    const titleMap = this._titleAssignment(files, requested);
    const remaining = files.filter((file) => (VIDEO_EXT_RE.test(file.name) && !isAppleDouble(file.name)) && !importedPaths.has(torrentPath(file.path)) && !isForeignFranchiseFile(file.path ?? file.name, opts?.title ?? hist?.title));
    const targets = requested.filter((target) => remaining.some((file) => this._matchesEpisode(file, target, requested, titleMap)));
    return targets.length ? { targets, previousFiles } : null;
  }

  restoreImported(rec) {
    if ((rec.replacementFailure && !rec.replacementFailure.discarded && rec.movedFiles) ||
        (rec.notifiedLibrary === false && rec.movedFiles?.some(file => file.episodePlacement))) {
      this.meta.set(rec.infoHash, { ...rec, movedFiles: rec.movedFiles, completed: false, notifiedLibrary: false });
    }
    this.importedHistory.set(rec.infoHash, {
      infoHash: rec.infoHash,
      magnetURI: rec.magnetURI ?? null,
      name: rec.name ?? rec.title ?? rec.infoHash,
      size: rec.size ?? 0,
      movedTo: rec.movedTo,
      movedFiles: rec.movedFiles,
      addedAt: rec.addedAt ?? null,
      completedAt: rec.completedAt ?? null,
      libraryRef: rec.libraryRef ?? null,
      replacementFailure: rec.replacementFailure,
      title: rec.title ?? null,
      year: rec.year ?? null,
      episodeTarget: rec.episodeTarget ?? null,
      episodeTargets: rec.episodeTargets ?? null,
      notifiedLibrary: rec.notifiedLibrary,
    });
  }

  // ─── Completion ──────────────────────────────────────────────────────────

  async onComplete(infoHash) {
    const m = this.meta.get(infoHash);
    if (!m || m.completed || m.processing || m.replacementFailure) return;
    if (m.importRetryAt && Date.now() < m.importRetryAt) return;
    m.processing = true;
    try {
      m.completedAt ??= Date.now();
      this.reconcileQueue();
      this.onChange();

      const snap = this._clientSnapshot(infoHash);
      snap.magnetURI ??= m.magnetURI;
      await retainMetainfo(this.cfg, infoHash, this._clientGet(infoHash)?.torrentFile).catch(() => {});
      const releaseInfo = parseRelease(snap.name ?? "");
      const mediaBase = {
        id: m.libraryRef?.split(":")[1] ?? snap.infoHash,
        title: m.title ?? snap.name ?? "Inconnu",
        type: this.cfg.category,
        href: m.libraryRef ? `/title/${this.cfg.category}/${m.year ?? ""}` : "#",
      };

      this.emitActivity("importing", {
        media: mediaBase,
        download: {
          client: this.constructor.name.replace("Backend", ""),
          infoHash: snap.infoHash,
          progress: 1, downloadSpeed: 0, uploadSpeed: 0, eta: 0,
          ratio: snap.ratio ?? 0, peers: snap.numPeers ?? 0, state: "downloading",
        },
        metadata: { libraryRef: m.libraryRef ?? undefined, year: m.year ?? undefined },
      });

      const limit = Number(this.cfg.seedRatio) || 0;
      if (!this.cfg.autoMoveOnComplete) {
        m.completed = true;
        m.completedAt ??= Date.now();
        if (!this.importedHistory.has(snap.infoHash)) {
          this.importedHistory.set(snap.infoHash, {
            infoHash: snap.infoHash, magnetURI: snap.magnetURI ?? null, name: snap.name,
            size: snap.length, movedTo: null,
            addedAt: m.addedAt, completedAt: m.completedAt, libraryRef: m.libraryRef ?? null,
            title: m.title ?? null, year: m.year ?? null,
          });
        }
        this.reconcileQueue();
        this.onChange();
        return;
      }

      if (limit <= 0) {
        await this._finish(snap, false).catch((e) => {
          console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] finish failed:`, e.message);
          this.emitActivity("failed", {
            media: mediaBase,
            failure: { code: "import_failed", message: e.message ?? "Échec du déplacement des fichiers" },
            metadata: { libraryRef: m.libraryRef ?? undefined },
          });
        });
      } else {
        if (m.movedTo) {
          // Already imported via linkOrCopy; seeding finished.
          // Only cleanup if the library notification actually went through.
          if (!m.notifiedLibrary && m.libraryRef) {
            // Notification never succeeded — retry before cleanup, on the same
            // spaced schedule as tick()'s retry loop: this branch runs on every
            // 5 s tick, and an unconditional call here hammered the library
            // with the same failing callback every 5 s, forever (Les Sisters S02).
            if (m.notifyInFlight || (m.lastNotifyAttempt && Date.now() - m.lastNotifyAttempt <= notifyRetryDelayMs(m.notifyFailures))) return;
            m.movedFiles ??= [];
            m.lastNotifyAttempt = Date.now();
            m.notifyInFlight = true;
            const ok = await this._notifyLibrary(m.libraryRef, m.movedFiles, snap.infoHash).finally(() => { m.notifyInFlight = false; });
            if (ok) { m.notifiedLibrary = true; m.notifyFailures = 0; } else m.notifyFailures = (m.notifyFailures ?? 0) + 1;
          }
          if (m.notifiedLibrary || !m.libraryRef) {
            await this._finish(snap, true).catch((e) => {
              console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] finish failed:`, e.message);
            });
          }
          return;
        }
        console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] → import ${snap.name ?? infoHash} → bibliothèque...`);
        const err = await this._import(snap, linkOrCopy).catch((e) => {
          console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] import failed:`, e.message);
          return e;
        });
        if (err) {
          // Un import qui échoue n'est JAMAIS abandonné : un téléchargement
          // terminé doit finir dans la bibliothèque quoi qu'il arrive. Avant,
          // 5 échecs posaient importAbandoned et la carte restait « bloquée à
          // 100 % » pour toujours (Les Sisters S04, 2026-12-09 : la tâche de
          // récupération avait déplacé les fichiers juste avant l'import du
          // moteur, qui ne trouvait plus sa source). Désormais :
          // 1. si la bibliothèque a déjà les fichiers de ce torrent, tick()
          //    l'adopte comme importé (_adoptLibraryImport) ;
          // 2. sinon, nouvel essai de plus en plus espacé (30 s → 2 h, sans
          //    rafale de journaux ni de notifications), avec la raison
          //    visible sur la carte (« Import en attente »).
          m.importFailCount = (m.importFailCount ?? 0) + 1;
          m.importError = String(err.message ?? err).slice(0, 300);
          m.importRetryAt = Date.now() + importRetryDelayMs(m.importFailCount);
          if (m.importFailCount === 1) {
            this.emitActivity("failed", {
              media: mediaBase,
              failure: { code: "import_failed", message: `${m.importError} — nouvel essai automatique` },
              metadata: { libraryRef: m.libraryRef ?? undefined },
            });
          }
          console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] import de ${snap.name ?? infoHash} en échec (essai ${m.importFailCount}) : ${m.importError} — nouvel essai à ${new Date(m.importRetryAt).toISOString()}`);
          this.onChange();
        } else {
          // Import succeeded (linkOrCopy). Notification was attempted inside
          // _import — if it succeeded, m.notifiedLibrary is true.
          m.importFailCount = 0;
          m.importError = null;
          m.importRetryAt = null;
          // Set completed only if library was notified (or no libraryRef).
          if (m.notifiedLibrary || !m.libraryRef) {
            m.completed = true;
          }
          m.completedAt ??= Date.now();
          // Cleanup here, not just inside _finish — once m.completed is set
          // above, tick() never calls onComplete() for this torrent again
          // (see the `if (m?.completed) continue;` guard), so the
          // `if (m.movedTo)` branch above (which reaches _finish(snap,true)
          // and ITS cleanup call) structurally cannot run a second time in
          // the normal success case. Without this, the download folder was
          // never actually cleaned up for a torrent that imported correctly
          // on the first try — the leftover symlinks/residue files just sat
          // there permanently. Gated the same way _finish gates it: only
          // after a successful import, regardless of notify status (matches
          // path A's model, where cleanup depends on the move succeeding,
          // not on notify succeeding — the retry loop in tick() handles a
          // failed notify independently via m.movedFiles). ALSO gated on
          // !m.symlinkVerificationFailed — _cleanupDownloadFolder deletes
          // the whole download folder unconditionally, so it must never run
          // when _swapForSymlink (above, inside _import) declined to touch
          // one of this torrent's files because its copy couldn't be
          // verified: that file is the only good copy left, sitting in the
          // exact folder this would otherwise wipe. ALSO gated on
          // !m.hasUnmatchedFiles — set by _import() when a downloaded video
          // file matched no episode target; cleanup deletes the whole
          // folder regardless of match status, so an unmatched file must
          // never be swept away with the rest (see the [import-match] log
          // lines for what specifically didn't match and why).
          if (!m.replacementFailure && this.cfg.autoMoveOnComplete && snap.name && !m.symlinkVerificationFailed && !m.hasUnmatchedFiles) {
            await this._cleanupDownloadFolder(snap);
          }
          if (!this.importedHistory.has(snap.infoHash)) {
            this.importedHistory.set(snap.infoHash, {
              infoHash: snap.infoHash, magnetURI: snap.magnetURI ?? null, name: snap.name,
              size: snap.length, movedTo: m.movedTo ?? null,
              addedAt: m.addedAt, completedAt: m.completedAt, libraryRef: m.libraryRef ?? null,
              title: m.title ?? null, year: m.year ?? null,
            });
          }
          const wasUpgrade = m.completedAt && (Date.now() - m.completedAt > 60_000);
          this.emitActivity(wasUpgrade ? "upgraded" : "imported", {
            media: mediaBase,
            release: {
              indexer: "Indexeur inconnu",
              releaseTitle: snap.name ?? "Release inconnue",
              protocol: "torrent",
              size: snap.length ?? 0,
              quality: releaseInfo.quality ?? releaseInfo.resolution ?? "Inconnue",
              score: 0, customFormats: [],
            },
            metadata: { libraryRef: m.libraryRef ?? undefined, year: m.year ?? undefined },
          });
        }
      }
    } finally {
      m.processing = false;
    }
  }

  // ─── Queue ───────────────────────────────────────────────────────────────

  reconcileQueue() {
    const max = this.cfg.maxActive || 0;
    if (max <= 0) return;
    const all = this._clientList().filter((t) => {
      const m = this.meta.get(t.infoHash);
      // completedAt = le travail demandé est fait (import lancé) : ce torrent ne doit plus
      // occuper un slot de la file, même s'il reste des octets à recevoir.
      return m && !m.completed && !m.userPaused && !m.completedAt && !this._isDone(t);
    });
    all.sort((a, b) => {
      const ma = this.meta.get(a.infoHash);
      const mb = this.meta.get(b.infoHash);
      // Torrents without dequeuedAt (never stalled) go FIRST; recently
      // unstalled ones are re-queued by their dequeuedAt — the most recent
      // recovery goes to the END of the queue.
      const da = ma?.dequeuedAt ?? 0;
      const db = mb?.dequeuedAt ?? 0;
      const pa = PRIORITY_RANK[ma?.priority ?? "medium"] ?? 1;
      const pb = PRIORITY_RANK[mb?.priority ?? "medium"] ?? 1;
      return da - db || pa - pb || Number(ma?.queued) - Number(mb?.queued) || (ma?.addedAt ?? 0) - (mb?.addedAt ?? 0);
    });
    let slotsUsed = 0;
    for (const t of all) {
      const m = this.meta.get(t.infoHash);
      if (m?.stalled) continue;
      const shouldRun = slotsUsed < max;
      if (shouldRun) slotsUsed++;
      if (shouldRun && m?.queued) {
        m.queued = false;
        Promise.resolve(this._clientResume(t.infoHash)).catch(() => {});
      } else if (!shouldRun && m && !m.queued) {
        m.queued = true;
        Promise.resolve(this._clientPause(t.infoHash)).catch(() => {});
      }
    }
  }

  // ─── Tick ────────────────────────────────────────────────────────────────

  tick() {
    // Retry failed _notifyLibrary calls for any torrent that has been
    // imported (movedTo set) but whose library callback never went through.
    // Runs every 15s — doesn't depend on _clientList() (torrent may have
    // been removed from the client after _finish cleanup).
    for (const [infoHash, m] of this.meta) {
      // m.movedFiles is set (even to []) once _import has run — checking
      // the array reference rather than its length lets a zero-match
      // import (see _import's notify call, which now fires even with no
      // moved files to release orphaned episodes back to "missing") retry
      // on the same 15s cadence if the callback itself failed, instead of
      // silently never retrying because [] is falsy-length.
      if (m?.libraryRef && m?.movedFiles && !m.notifiedLibrary && !m.replacementFailure?.discarded
          && (!m.replacementFailure?.retryAt || Date.now() >= m.replacementFailure.retryAt)
          && !m.notifyInFlight && (!m.lastNotifyAttempt || Date.now() - m.lastNotifyAttempt > notifyRetryDelayMs(m.notifyFailures))) {
        m.lastNotifyAttempt = Date.now();
        m.notifyInFlight = true;
        this._notifyLibrary(m.libraryRef, m.movedFiles, infoHash)
          .then((ok) => { if (ok) { m.notifiedLibrary = true; m.completed = true; m.notifyFailures = 0; } else m.notifyFailures = (m.notifyFailures ?? 0) + 1; })
          .catch(() => {})
          .finally(() => { m.notifyInFlight = false; });
      }
    }

    for (const t of this._clientList()) {
      const m = this.meta.get(t.infoHash);
      if (m?.completed) continue;
      if (m?.missingSeriesPack && !m.rejectionInFlight && !m.finishing &&
          (!m.lastRejectionAttempt || Date.now() - m.lastRejectionAttempt > 15_000)) {
        m.lastRejectionAttempt = Date.now();
        m.rejectionInFlight = true;
        this._rejectMissingSeriesPack(t.infoHash, m).catch(() => {}).finally(() => { m.rejectionInFlight = false; });
      }
      this._checkStall(t);
      // Torrent sans source (bloqué, ou import en échec) dont la bibliothèque a
      // peut-être déjà les fichiers — ex. après un redémarrage, quand la source
      // déplacée par la récupération ne se revérifie plus qu'à 0 %.
      if (m?.libraryRef && !m.finishing && !m.processing && (m.stalled || m.importError)) {
        this._adoptLibraryImport(t.infoHash).catch(() => {});
      }
      if (this._isDone(t) && !m?.finishing) {
        this.onComplete(t.infoHash).catch((e) =>
          console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] onComplete tick failed:`, e.message)
        );
      }
    }
  }

  async _rejectMissingSeriesPack(infoHash, m) {
    if (!m.rejectionAcknowledged) {
      const response = await fetch(`${WEB_CALLBACK_URL}/api/library/reject-series-pack`, {
        method: "POST", headers: { "content-type": "application/json", "x-movviz-token": ENGINE_TOKEN },
        body: JSON.stringify({ libraryRef: m.libraryRef, infoHash, releaseTitle: m.autoPackReleaseTitle ?? this._clientSnapshot(infoHash)?.name ?? "" }),
      });
      if (!response.ok) return;
      m.rejectionAcknowledged = true;
    }
    // Keep all files: this only removes the torrent from the queue.
    const removed = await this.remove(infoHash, false);
    if (removed) {
      // Resume the same acquisition after the queue has actually been cleared.
      fetch(`${WEB_CALLBACK_URL}/api/library/reject-series-pack`, {
        method: "POST", headers: { "content-type": "application/json", "x-movviz-token": ENGINE_TOKEN },
        body: JSON.stringify({ libraryRef: m.libraryRef, infoHash, retry: true }),
      }).catch(() => {});
    }
  }

  // ─── Commands ────────────────────────────────────────────────────────────

  async remove(infoHash, deleteData) {
    infoHash = infoHash.toLowerCase();
    if (this.manualSeed?.report(infoHash) && !(await this.manualSeed.stop(infoHash))) return false;
    const m = this.meta.get(infoHash);
    if (m?.processing && m.libraryRef) return false;
    const pendingImport = m ?? this.importedHistory.get(infoHash);
    // A moved file is already part of the media library even when the web
    // callback has not committed its episode association yet. Keep the
    // torrent's import metadata until that association is confirmed; clearing
    // the download queue must never erase the only recovery path for it.
    if (pendingImport?.libraryRef && pendingImport.movedFiles && !pendingImport.notifiedLibrary && !pendingImport.replacementFailure?.discarded) {
      if (pendingImport.replacementFailure) {
        // The library already refused this replacement and kept its existing
        // file, so this download is not the only copy of anything. Notifying
        // would just be refused again until the retry budget runs out, leaving
        // the row undeletable for ~40 min: a user remove abandons it now with
        // the same cleanup the exhausted budget performs.
        await this._abandonRefusedReplacement(infoHash, pendingImport);
      } else if (!(await this._notifyLibrary(pendingImport.libraryRef, pendingImport.movedFiles, infoHash))) return false;
    }
    if (!m) {
      // Completed/imported torrent: clean the history entry.
      if (this.importedHistory.has(infoHash)) {
        this.importedHistory.delete(infoHash);
        await this._dropCachedTorrentFile?.(infoHash);
        this.onChange();
        return true;
      }
      return false;
    }
    m.finishing = true;
    const snap = this._clientSnapshot(infoHash);
    // _clientRemove can silently fail to resolve the client's internal handle
    // (client lookup miss) and return false without
    // throwing — confirmed live: this used to fall straight through to
    // meta.delete() below regardless, wiping libraryRef and every other
    // bookkeeping field while the torrent kept running/seeding in the actual
    // client, completely untouched. From that point Movviz had zero record
    // of it ever existing — showing up later as a permanently "unlinked"
    // torrent with no way back short of a blind filename-matching recovery
    // scan. Only wipe this backend's own state once the client itself
    // confirms the torrent is actually gone (either _clientRemove returned
    // true, or an independent _clientGet lookup shows it's no longer there).
    const removed = await this._clientRemove(infoHash, deleteData).catch(() => false);
    if (!removed && this._clientGet(infoHash)) {
      m.finishing = false;
      return false;
    }
    if (deleteData && !m.completed && snap?.name) {
      const safeName = snap.name.replace(/[/\\:]/g, "_").replace(/\.\.+/g, "_");
      const cleanupTarget = path.join(this.cfg.downloadPath, safeName);
      const resolved = path.resolve(cleanupTarget);
      if (resolved.startsWith(path.resolve(this.cfg.downloadPath)) && resolved !== path.resolve(this.cfg.downloadPath)) {
        await fsp.rm(resolved, { recursive: true, force: true }).catch(() => {});
      }
      for (const f of (snap.files ?? [])) {
        const fp = f.path ? (path.isAbsolute(f.path) ? f.path : path.join(this.cfg.downloadPath, f.path)) : null;
        if (fp && path.resolve(fp).startsWith(path.resolve(this.cfg.downloadPath))) {
          try { await fsp.unlink(fp); } catch {}
        }
      }
      try {
        const dlPath = path.resolve(this.cfg.downloadPath);
        const entries = await fsp.readdir(dlPath, { withFileTypes: true });
        for (const e of entries) {
          if (e.isDirectory()) {
            const dp = path.join(dlPath, e.name);
            try {
              const contents = await fsp.readdir(dp, { withFileTypes: true, recursive: true });
              const hasVideo = contents.some((c) => c.isFile() && (VIDEO_EXT_RE.test(c.name) && !isAppleDouble(c.name)));
              if (!hasVideo) await fsp.rm(dp, { recursive: true, force: true });
              else try { await fsp.rmdir(dp); } catch {}
            } catch { try { await fsp.rmdir(dp); } catch {} }
          }
        }
      } catch {}
    }
    await this._dropCachedTorrentFile?.(infoHash);
    this.importedHistory.delete(infoHash);
    this.meta.delete(infoHash);
    this.reconcileQueue();
    this.onChange();
    return true;
  }

  async pause(infoHash) {
    const key = infoHash.toLowerCase();
    const m = this.meta.get(key) ?? this.meta.get(infoHash);
    const previouslyPaused = m?.userPaused;
    if (m) m.userPaused = true;
    // Ensure the persisted meta key is lowercased for future lookups
    if (m && this.meta.has(infoHash) && infoHash !== key) {
      this.meta.set(key, m);
      this.meta.delete(infoHash);
    }
    let ok = false;
    try { ok = await this._clientPause(key); } catch { /* reported to caller */ }
    if (!ok && m) m.userPaused = previouslyPaused;
    this.onChange();
    return ok;
  }

  async resume(infoHash) {
    const key = infoHash.toLowerCase();
    const m = this.meta.get(key) ?? this.meta.get(infoHash);
    let ok = false;
    try { ok = await this._clientResume(key); } catch { /* reported to caller */ }
    if (!ok) return false;
    if (m) {
      m.userPaused = false;
      m.stalled = false;
      m.stalledAt = null;
      m.dequeuedAt = null;
      m.queued = false;
      m.lastActivityAt = Date.now();
      m.lastActivitySampleAt = null;
    }
    if (m && this.meta.has(infoHash) && infoHash !== key) {
      this.meta.set(key, m);
      this.meta.delete(infoHash);
    }
    this.onChange();
    return true;
  }

  /**
   * Post-completion manual seed toggle — deliberately separate from pause()/
   * resume() above (those are "pause the active download", a different
   * concept). Only valid once a torrent is completed; state only flips on
   * confirmed success so a failed stop never lies that uploads actually
   * stopped, and a failed start never claims seeding is active.
   */
  async startSeeding(infoHash) {
    infoHash = infoHash.toLowerCase();
    const rec = this.importedHistory.get(infoHash);
    const m = this.meta.get(infoHash);
    if (!rec || m?.replacementFailure || rec.replacementFailure || (m && (!m.completed || m.processing || (m.libraryRef && !m.notifiedLibrary)))) return false;
    if (["verifying", "full", "partial"].includes(this.manualSeed.report(infoHash)?.state)) return true;
    // Detach any remaining download handle before opening library data read-only.
    if (this._clientGet(infoHash)) {
      const removed = await this._clientRemove(infoHash, false).catch(() => false);
      if (!removed && this._clientGet(infoHash)) return false;
    }
    return this.manualSeed.start(rec);
  }

  async stopSeeding(infoHash) {
    infoHash = infoHash.toLowerCase();
    if (!this.importedHistory.has(infoHash)) return false;
    return this.manualSeed.stop(infoHash);
  }

  setSequential(infoHash, on) {
    const m = this.meta.get(infoHash);
    if (m) m.sequential = on;
    return this._clientSetSequential(infoHash, on);
  }

  setFilePriorities(infoHash, p) {
    return this._clientSetFilePriorities(infoHash, p);
  }

  setPriority(infoHash, priority) {
    const m = this.meta.get(infoHash);
    if (m) {
      m.priority = priority;
      // Override manuel : remonte dans la file (efface la remise en dernier du
      // recovery) et débloque un torrent stalled (le remet en course — il sera
      // re-stallé 2 min plus tard s'il ne bouge toujours pas).
      if (m.dequeuedAt) m.dequeuedAt = null;
      if (m.stalled) {
        m.stalled = false;
        m.stalledAt = null;
        // Réarme le compteur d'activité : le re-stall ne survient qu'après
        // 2 min d'inactivité réelle, pas immédiatement au tick suivant.
        m.lastActivityAt = Date.now();
        if (m.queued) {
          m.queued = false;
          Promise.resolve(this._clientResume(infoHash)).catch(() => {});
        }
      }
    }
    this._clientSetPriority(infoHash, priority);
    this.reconcileQueue();
    this.onChange();
    return true;
  }

  detail(infoHash) {
    const t = this._clientGet(infoHash);
    if (t) return this.summary(t, true);
    const rec = this.importedHistory.get(infoHash);
    if (rec) return this.importedSummary(rec);
    return null;
  }

  // ─── Reporting ───────────────────────────────────────────────────────────

  summary(t, detail = false) {
    const m = this.meta.get(t.infoHash);
    const imported = this.importedHistory?.get(t.infoHash);
    if (!m && imported) return this.importedSummary(imported);
    const bytesComplete = Number(t.length) > 0 && Number(t.downloaded) >= Number(t.length);
    const isSeeding = m?.seeding || this._isDone(t) || bytesComplete;
    // Re-hash phase after a restart, reported by
    // the backend as t.verifying. Must win over stalled/queued so a torrent
    // mid-verification never shows as blocked or stuck in the queue.
    const verifying = !!t.verifying || !!m?.verifying;
    const state = m?.replacementFailure ? "blocked" : m?.importError ? "blocked" : verifying ? "verifying" : m?.completed ? (m.seeding ? "seeding" : "completed") : m?.userPaused ? "paused" : isSeeding ? "seeding" : m?.stalled ? "blocked" : m?.queued ? "queued" : "downloading";
    const base = {
      infoHash: t.infoHash,
      name: t.name ?? t.infoHash,
      size: t.length ?? 0,
      length: t.length ?? 0,
      downloaded: t.downloaded ?? 0,
      progress: t.length > 0 ? (t.downloaded ?? 0) / t.length : 0,
      downloadSpeed: t.downloadSpeed ?? 0,
      uploadSpeed: t.uploadSpeed ?? 0,
      numPeers: t.numPeers ?? 0,
      ratio: t.ratio ?? 0,
      timeRemaining: t.timeRemaining ?? null,
      state,
      addedAt: m?.addedAt ?? null,
      completedAt: m?.completedAt ?? null,
      libraryRef: m?.libraryRef ?? null,
      title: m?.title ?? null,
      year: m?.year ?? null,
      priority: m?.priority ?? "medium",
      sequential: m?.sequential ?? false,
      userPaused: m?.userPaused ?? false,
      queued: m?.queued ?? false,
      stalled: m?.stalled ?? false,
      // Confirmed manual post-import sharing; the badge follows this flag.
      replacementFailure: m?.replacementFailure,
      // Téléchargement terminé dont l'import attend un nouvel essai : la carte
      // affiche « Import en attente » et la raison, pas « aucune source ».
      ...(m?.importError ? { importPending: { message: m.importError, retryAt: m.importRetryAt ?? null, attempts: m.importFailCount ?? 0 } } : {}),
      seeding: m?.seeding ?? false,
      category: this.cfg.category,
      instanceId: this.cfg.id,
      ...(m?.movedFiles?.some(file => file.episodePlacement) ? { movedTo: m.movedTo, movedFiles: m.movedFiles } : {}),
    };
    if (detail) base.files = (t.files ?? []).map((f) => ({
      name: f.name, path: f.path, length: f.length, downloaded: f.downloaded ?? 0,
    }));
    return this._seedSummary(base);
  }

  _seedSummary(base) {
    const seed = this.manualSeed?.report(base.infoHash);
    if (!seed) return base;
    const { uploadSpeed, numPeers, uploaded, ratio, ...seedStatus } = seed;
    const seeding = seed.state === "full" || seed.state === "partial";
    return { ...base, seedStatus, seeding, state: seed.state === "verifying" ? "verifying" : seeding ? "seeding" : "completed", downloadSpeed: 0, uploadSpeed, numPeers, uploaded, ratio };
  }

  importedSummary(rec) {
    return this._seedSummary({
      infoHash: rec.infoHash,
      replacementFailure: rec.replacementFailure,
      name: rec.name,
      size: rec.size,
      length: rec.size,
      downloaded: rec.size,
      progress: 1,
      downloadSpeed: 0,
      uploadSpeed: 0,
      numPeers: 0,
      ratio: 0,
      state: rec.replacementFailure ? "blocked" : "completed",
      addedAt: rec.addedAt,
      completedAt: rec.completedAt,
      libraryRef: rec.libraryRef ?? null,
      title: rec.title ?? null,
      year: rec.year ?? null,
      priority: "medium",
      sequential: false,
      userPaused: false,
      queued: false,
      stalled: false,
      // A torrent restored from history after an engine restart has no live
      // client-side handle behind it (WebTorrent's in-memory client is gone)
      // — nothing is genuinely seeding until the user explicitly toggles it
      // back on, so this is never true for an imported/restored record.
      seeding: false,
      category: this.cfg.category,
      instanceId: this.cfg.id,
      movedTo: rec.movedTo ?? null,
      ...(rec.movedFiles?.some(file => file.episodePlacement) ? { movedFiles: rec.movedFiles } : {}),
    });
  }

  list() {
    const out = [];
    const seen = new Set();
    for (const t of this._clientList()) {
      out.push(this.summary(t));
      seen.add(t.infoHash);
    }
    for (const rec of this.importedHistory.values()) {
      if (!seen.has(rec.infoHash)) out.push(this.importedSummary(rec));
    }
    return out;
  }

  // ─── Persistence ─────────────────────────────────────────────────────────

  persistable() {
    const out = [];
    const seen = new Set();
    for (const t of this._clientList()) {
      const m = this.meta.get(t.infoHash);
      if (!m) continue;
      seen.add(t.infoHash);
      out.push({
        infoHash: t.infoHash,
        magnetURI: t.magnetURI ?? m.magnetURI ?? null,
        name: t.name ?? t.infoHash,
        size: t.length ?? 0,
        addedAt: m.addedAt,
        completedAt: m.completedAt,
        movedTo: m.movedTo,
        movedFiles: this.importedHistory.get(t.infoHash)?.movedFiles ?? m.movedFiles,
        notifiedLibrary: m.notifiedLibrary ?? this.importedHistory.get(t.infoHash)?.notifiedLibrary,
        replacementFailure: m.replacementFailure,
        libraryRef: m.libraryRef ?? null,
        title: m.title ?? null,
        year: m.year ?? null,
        episodeTarget: m.episodeTarget ?? null,
        episodeTargets: m.episodeTargets ?? null,
        ...(m.previousFanKaiFiles?.length && !m.movedTo ? { previousFanKaiFiles: m.previousFanKaiFiles } : {}),
        rejectMissingSeriesPack: m.rejectMissingSeriesPack === true,
        autoPackReleaseTitle: m.autoPackReleaseTitle ?? null,
        userPaused: m.userPaused,
        sequential: m.sequential,
        priority: m.priority,
        stalled: m.stalled ?? false,
        stalledAt: m.stalledAt ?? null,
        dequeuedAt: m.dequeuedAt ?? null,
        paused: m.userPaused,
      });
    }
    for (const rec of this.importedHistory.values()) {
      if (seen.has(rec.infoHash)) continue;
      out.push({
        infoHash: rec.infoHash,
        magnetURI: rec.magnetURI,
        name: rec.name,
        size: rec.size,
        movedTo: rec.movedTo,
        replacementFailure: this.meta.get(rec.infoHash)?.replacementFailure ?? rec.replacementFailure,
        movedFiles: rec.movedFiles ?? this.meta.get(rec.infoHash)?.movedFiles,
        notifiedLibrary: rec.notifiedLibrary ?? this.meta.get(rec.infoHash)?.notifiedLibrary,
        addedAt: rec.addedAt,
        completedAt: rec.completedAt,
        libraryRef: rec.libraryRef,
        title: rec.title,
        year: rec.year,
      episodeTarget: rec.episodeTarget ?? null,
      episodeTargets: rec.episodeTargets ?? null,
        userPaused: false,
        sequential: false,
        priority: "medium",
        paused: false,
      });
    }
    return out;
  }

  applyConfig(patch) {
    Object.assign(this.cfg, patch);
    this._applyThrottle?.();
    this._seedClient?.throttleUpload((this.cfg.uploadLimitKbps || 0) * 1024 || -1);
  }

  // ─── Import files (shared) ───────────────────────────────────────────────

  /** Recovery uses the same persisted selection/placement as first import.
   * Never reconstruct an ambiguous anime episode from a leftover filename. */
  async retryEpisodePlacementImport(infoHash) {
    const m = this.meta.get(infoHash);
    const targets = m?.episodeTargets ?? (m?.episodeTarget ? [m.episodeTarget] : []);
    if (!m?.libraryRef || !targets.length || targets.some(t => !t.library || !t.placement)) throw new Error("episode_placement_recovery_unavailable");
    if (m.movedTo && m.movedFiles) {
      const ok = await this._notifyLibrary(m.libraryRef, m.movedFiles, infoHash);
      if (!ok) throw new Error("episode_placement_callback_pending");
      return { ok: true, files: m.movedFiles };
    }
    const handle = this._clientGet(infoHash);
    if (!handle || !this._isDone(handle)) throw new Error("episode_placement_download_incomplete");
    const snapshot = this._clientSnapshot(infoHash);
    await this._import(snapshot, Number(this.cfg.seedRatio) > 0 ? linkOrCopy : movePath);
    if (!m.notifiedLibrary) throw new Error("episode_placement_callback_pending");
    m.completed = true;
    this.onChange();
    return { ok: true, files: m.movedFiles };
  }

  async _import(snap, transfer) {
    const m = this.meta.get(snap.infoHash);
    if (!m || m.movedTo) return;

    const naming = loadNamingTemplates();
    const movedFiles = [];
    const targetList = m.episodeTargets ?? (m.episodeTarget ? [m.episodeTarget] : null);
    const fanVersion = targetsLookLikeFanVersion(targetList ?? []);
    // Remember which target each file was selected for — _matchesEpisode
    // already resolves season/episode for files whose name carries neither
    // (path-based season + absolute-numbering fallback, see below it). That
    // resolution is otherwise thrown away: the per-file loop below re-parses
    // file.name from scratch and would end up with season/episode both null
    // for exactly those files.
    const matchedTargetByFile = new Map();
    const placementByFile = new Map();
    validateEpisodeTargets(targetList ?? []);
    const titleMap = targetList ? this._titleAssignment(snap.files, targetList) : null;
    const availableFiles = snap.files.filter((f) => {
      if (f.selected === false) return false;
      if (!targetList) return true;
      if (fanVersion && !(VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name))) return false;
      if (isForeignFranchiseFile(f.path ?? f.name, m.title)) return false;
      const matches = targetList.filter((t) => this._matchesEpisode(f, t, targetList, titleMap));
      if (matches.length) {
        matchedTargetByFile.set(f, matches[0]);
        const placement = resolveEpisodePlacement(matches, parseRelease(f.name), f.name);
        if (placement) placementByFile.set(f, placement);
      }
      return matches.length > 0;
    });
    // Validate every destination identity before transferring the first file.
    const presentations = new Map();
    for (const explicit of placementByFile.values()) if (explicit.presentation) {
      const previous = presentations.get(explicit.presentation.folder);
      if (previous && JSON.stringify(previous) !== JSON.stringify(explicit.presentation)) throw new Error("conflicting_episode_presentation");
      presentations.set(explicit.presentation.folder, explicit.presentation);
    }
    for (const presentation of presentations.values()) await ensurePresentationFolder(this.cfg.completedPath, presentation);

    // Diagnostic: a video file that's actually part of this torrent but
    // matched NO target is exactly how a season pack silently loses episodes
    // — confirmed live twice (Dragon Ball Super, Blood Lad): the torrent
    // downloads 100%, but _matchesEpisode only recognizes a subset of files
    // against episodeTargets, and _cleanupDownloadFolder then deletes
    // literally everything in the download folder regardless, including the
    // unmatched originals — an unrecoverable loss with no trace of what
    // those files even were. Log every miss with enough detail (parsed
    // season/episode, path-derived season, raw name) to diagnose why the
    // match failed, and flag the torrent so cleanup below refuses to run
    // instead of destroying files nothing ever accounted for.
    if (targetList) {
      // Exclude tiny video files — bundled samples/trailers are almost
      // always well under this, never a real episode, and would otherwise
      // trip the guard on an import that's actually completely fine.
      const MIN_EPISODE_BYTES = 50 * 1024 * 1024;
      const unmatchedVideo = snap.files.filter(
        (f) => f.selected !== false && (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name)) && !matchedTargetByFile.has(f) && (f.length ?? 0) >= MIN_EPISODE_BYTES
      );
      if (unmatchedVideo.length > 0) {
        m.hasUnmatchedFiles = true;
        console.warn(
          `[engine:${this.cfg.id}][${this.cfg.logTag}][import-match] ${snap.name}: ${unmatchedVideo.length} fichier(s) vidéo non apparié(s) sur ${targetList.length} cible(s), ${matchedTargetByFile.size} apparié(s) — nettoyage désactivé pour ce torrent.`
        );
        for (const f of unmatchedVideo) {
          const info = parseRelease(f.name);
          console.warn(
            `[engine:${this.cfg.id}][${this.cfg.logTag}][import-match]   ✗ ${f.path} — parsed S${info.season ?? "?"}E${info.episode ?? "?"}, pathSeason=${this._seasonFromPath(f.path) ?? "?"}`
          );
        }
      }
    }

    if (!naming.enabled && placementByFile.size === 0) {
      let firstDest = null;
      for (const file of availableFiles) {
        const src = path.isAbsolute(file.path) ? file.path : path.join(this.cfg.downloadPath, file.path);
        const dest = path.join(this.cfg.completedPath, file.path);
        await transfer(src, dest);
        // Replace download copy with symlink → library to seed from
        // the library file (saves disk and keeps library as single source of truth).
        if (transfer === linkOrCopy) {
          if (!(await this._swapForSymlink(src, dest))) m.symlinkVerificationFailed = true;
        }
        firstDest ??= path.join(this.cfg.completedPath, snap.name);
        // Keep the torrent's original identity independently of the library filename.
        const kaamelottEpisode = kaamelottLongEpisode(file.name);
        const fanTarget = fanVersion ? matchedTargetByFile.get(file) : null;
        movedFiles.push({ path: dest, quality: null, resolution: null, size: file.length, ...(fanTarget ? { season: fanTarget.season, episode: fanTarget.episode } : kaamelottEpisode != null ? { season: 5, episode: kaamelottEpisode, episodeEnd: null } : {}), originalPath: torrentPath(path.isAbsolute(file.path) ? path.relative(this.cfg.downloadPath, file.path) : file.path) });
      }
      m.movedTo = firstDest ?? this.cfg.completedPath;
    } else {
      const videoFiles = availableFiles.filter((f) => (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name)));
      // The empty-videoFiles fallback below exists for genuinely unusual
      // rips (e.g. ISO) whose extension VIDEO_EXT_RE doesn't cover — but it
      // must never pick up known junk (nfo/txt/jpg/sfv/...) as "the episode
      // to rename": confirmed live (Smallville intégrale) — once every real
      // video file had already been matched/moved on an earlier partial run,
      // videoFiles came back empty and the fallback tried to rename the
      // release's leftover .nfo to an episode filename (e.g. "S03E02.nfo"),
      // failing with ENOENT once that file didn't match what was on disk.
      // These extras aren't used for anything (Movviz has no .nfo parsing —
      // TMDb/TVDB drive all metadata) and are already swept up unconditionally
      // by _cleanupDownloadFolder once the torrent finishes, so simply
      // leaving them out of `targets` here is enough — no separate delete needed.
      const nonJunk = availableFiles.filter((f) => !JUNK_EXT_RE.test(f.name));
      let targets = videoFiles.length ? videoFiles : nonJunk;
      // A movie is exactly one video file. Importing every file of a torrent
      // into the movie folder is how a season pack ended up as 12 "Title
      // (2026) (2).mkv … (13).mkv" (avoidCollision suffixes) next to the
      // film: a torrent with several episode files is not a movie at all —
      // import nothing (the library releases the movie back to "missing");
      // otherwise keep only the largest file and leave extras/samples out.
      if (this.cfg.category !== "series" && targets.length > 1) {
        const episodic = targets.filter((f) => parseRelease(f.name).episode != null);
        if (episodic.length >= 2) {
          console.warn(`[engine:${this.cfg.id}][${this.cfg.logTag}]   ${snap.name} — ${episodic.length} fichiers d'épisodes dans un torrent « film » : import refusé`);
          targets = [];
        } else {
          targets = [targets.reduce((a, b) => (b.length > a.length ? b : a))];
        }
      }
      const releaseInfo = parseRelease(snap.name);
      let firstDest = null;
      for (const file of targets) {
        const fileInfo = parseRelease(file.name);
        // Clone ! Ne PAS réutiliser releaseInfo directement : la résolution
        // matchedTarget ci-dessous mute `info` — l'objet partagé corromprait
        // tous les fichiers suivants (confirmé live : un pack Trigun entier
        // renommé 25× "S01E03" puis "S01E04").
        const fromRelease = !(fileInfo.season != null || fileInfo.episode != null);
        const info = { ...(fromRelease ? releaseInfo : fileInfo) };
        // The release name describes the whole torrent: its episode (or range,
        // « S01E10-E19 ») belongs to no single file of a multi-file pack.
        // Stamped on each of them, every file claimed the whole range and the
        // library linked the first one to all those episodes (Beavis and
        // Butt-Head, The Beast, Close Enough… 2026-11-16). Only its season is
        // kept; the episode comes from the matched target below, or stays
        // unknown — an unplaced file is safer than a wrongly placed one.
        if (fromRelease && targets.length > 1) { info.episode = null; info.episodeEnd = null; }
        if (m.title) info.title = m.title;
        if (m.year) info.year = String(m.year);
        const kaamelottEpisode = kaamelottLongEpisode(file.name);
        if (kaamelottEpisode != null) {
          info.season = 5;
          info.episode = kaamelottEpisode;
          info.episodeEnd = null;
        }
        const matchedTarget = matchedTargetByFile.get(file);
        if (fanVersion && matchedTarget && fankaiPartNumber(file.name) != null) {
          info.season = matchedTarget.season;
          info.episode = matchedTarget.episode;
          info.episodeEnd = null;
        }
        // Neither the filename nor the overall release name carried a season
        // and/or episode (e.g. an anime pack with absolute episode numbering,
        // or per-season subfolders but season-less filenames). Without a
        // fallback, `info.season`/`info.episode` stay null, which both
        // misfiles the library folder ("Season 00") and — more importantly —
        // makes the library-side import (applyImportedFiles) unable to match
        // this file to any episode: the "series"/"season"/"episode" branches
        // all require a concrete season/episode number (movedFileCoversEpisode
        // returns false whenever f.episode is null). Reuse the target this
        // file was already matched against above (same _matchesEpisode call,
        // which already resolves season via folder path and episode via
        // absolute-number-in-filename) rather than re-guessing blind.
        if (info.season == null || info.episode == null) {
          if (matchedTarget) {
            if (info.season == null) info.season = matchedTarget.season;
            if (info.episode == null) info.episode = matchedTarget.episode;
          } else if (info.season == null) {
            const pathSeason = this._seasonFromPath(file.path);
            if (pathSeason != null) info.season = pathSeason;
          }
        }
        const explicit = placementByFile.get(file);
        if (explicit) {
          info.season = explicit.placement.season;
          info.episode = explicit.placement.episode;
          info.episodeEnd = explicit.placement.episodeEnd ?? null;
          if (explicit.presentation) { info.title = explicit.presentation.title; info.year = String(explicit.presentation.year); }
        }
        const ctx = buildContext(info);
        const ext = path.extname(file.name);
        let dest;
        let stagedFor;
        if (this.cfg.category === "series") {
          const { title: plainTitle, hint: plexIdHint } = splitPlexIdHint(ctx.title);
          const fileCtx = plexIdHint ? { ...ctx, title: plainTitle } : ctx;
          const seriesFolder = explicit?.presentation?.folder ?? renderSegment(naming.seriesFolder, fileCtx, naming.useDotsInsteadOfSpaces) + (plexIdHint && !naming.useDotsInsteadOfSpaces ? ` ${plexIdHint}` : "");
          // Specials always land in a literal "Specials" folder regardless of
          // the user's season-folder template — Plex specifically expects
          // "Specials" or "Season 00", and there's no real reason to let the
          // naming template vary for this one folder the way it can for
          // regular seasons.
          const seasonFolder = ctx.season === 0 ? "Specials" : explicit ? `Season ${String(ctx.season).padStart(2, "0")}` : renderSegment(naming.seasonFolder, ctx, naming.useDotsInsteadOfSpaces);
          // A series file whose episode number couldn't be resolved (no target
          // list on the torrent, filename/release name carrying none, no path
          // season) would render an EMPTY "S01E" placeholder in the episode
          // template — and every such file in the same pack would collide on
          // the SAME destination path, each rename silently overwriting the
          // previous one (confirmed live: a full season pack collapsed into a
          // single "Noblesse - S01E.mkv"). Keep the original basename instead:
          // unique per file, never overwritten, still discoverable by the
          // rename/rescan tooling once an episode can be identified.
          let fileName =
            info.episode == null
              ? path.basename(file.name)
              : renderSegment(naming.episodeFile, fileCtx, naming.useDotsInsteadOfSpaces) + ext;
          if (explicit) {
            const rendered = parseRelease(fileName);
            if (rendered.season !== info.season || rendered.episode !== info.episode || (rendered.episodeEnd ?? null) !== (info.episodeEnd ?? null)) {
              const range = explicit.placement.episodeEnd ? `-E${String(explicit.placement.episodeEnd).padStart(2, "0")}` : "";
              fileName = renderSegment("{title} - S{season:00}E{episode:00}", fileCtx, naming.useDotsInsteadOfSpaces) + range + ext;
            }
          }
          // Placement explicite (Bleach) : le chemin choisi par le moteur reste celui de la bibliothèque, on garde « (n) ».
          ({ dest, stagedFor } = await placeOrStage(path.join(this.cfg.completedPath, seriesFolder, seasonFolder, fileName), { completedPath: this.cfg.completedPath, infoHash: snap.infoHash, stage: !explicit }));
        } else {
          const movieFolder = renderSegment(naming.movieFolder, ctx, naming.useDotsInsteadOfSpaces);
          const fileName = renderSegment(naming.movieFile, ctx, naming.useDotsInsteadOfSpaces) + ext;
          ({ dest, stagedFor } = await placeOrStage(path.join(this.cfg.completedPath, movieFolder, fileName), { completedPath: this.cfg.completedPath, infoHash: snap.infoHash, stage: true }));
        }
        const src = path.isAbsolute(file.path) ? file.path : path.join(this.cfg.downloadPath, file.path);
        await transfer(src, dest);
        if (transfer === linkOrCopy) {
          if (!(await this._swapForSymlink(src, dest))) m.symlinkVerificationFailed = true;
        }
        firstDest ??= dest;
        // Taille réellement posée sur le disque : le torrent est déjà validé morceau par morceau (SHA-1),
        // la longueur annoncée n'est qu'une indication — elle ne doit pas faire refuser l'import.
        const placedSize = (await fsp.stat(dest).catch(() => null))?.size || file.length;
        if (placedSize !== file.length) {
          console.warn(`[engine:${this.cfg.id}][${this.cfg.logTag}]   taille sur le disque ≠ longueur du torrent pour ${path.basename(dest)} : ${placedSize} octets sur le disque, ${file.length} annoncés`);
        }
        movedFiles.push({
          path: dest, quality: ctx.quality || null, resolution: ctx.resolution || null,
          videoCodec: ctx.videoCodec || null, audioCodec: ctx.audioCodec || null,
          hdr: ctx.hdr || null, source: ctx.source || null, size: placedSize,
          ...(stagedFor ? { stagedFor } : {}),
          season: explicit?.library.season ?? info.season ?? null, episode: explicit?.library.episode ?? info.episode ?? null,
          episodeEnd: explicit?.library.episodeEnd ?? info.episodeEnd ?? null,
          ...(explicit ? { episodePlacement: explicit } : {}),
          // See the equivalent comment in the !naming.enabled branch above.
          originalPath: torrentPath(path.isAbsolute(file.path) ? path.relative(this.cfg.downloadPath, file.path) : file.path),
        });
      }
      m.movedTo = firstDest ?? this.cfg.completedPath;
    }

    this.importedHistory.set(snap.infoHash, {
      infoHash: snap.infoHash, magnetURI: snap.magnetURI ?? null, name: snap.name,
      size: snap.length, movedTo: m.movedTo, addedAt: m.addedAt,
      completedAt: m.completedAt, libraryRef: m.libraryRef ?? null,
      title: m.title ?? null, year: m.year ?? null,
      episodeTarget: m.episodeTarget ?? null, episodeTargets: m.episodeTargets ?? null,
      ...(movedFiles.some(file => file.episodePlacement) ? { notifiedLibrary: false } : {}),
      // Original torrent paths survive import and process restarts for manual seed.
      movedFiles: [...(m.previousFanKaiFiles ?? []), ...movedFiles].map((f) => ({ ...f })),
    });

    this.onChange();
    // Notify even with zero moved files — confirmed live (Futurama S6): a
    // "season pack" release can download 100% and structurally not contain
    // ANY of the targeted episodes at all (e.g. a release group's own
    // "season 6" only covers a different episode range than TMDb/TVDB's —
    // not a filename-parsing bug, the episodes just genuinely aren't in this
    // release). Previously this branch only ran when movedFiles.length > 0,
    // so the library callback — and with it applyImportedFiles's
    // releaseIfOrphaned reset — never fired, leaving every targeted episode
    // stuck on "downloading" forever with no path back to "missing" for a
    // retry. The callback (and the web app's route) both already handle an
    // empty files array correctly: every episode still claiming this
    // infoHash gets released back to "missing" instead of silently orphaned.
    if (m.libraryRef) {
      m.movedFiles = movedFiles;
      const ok = await this._notifyLibrary(m.libraryRef, movedFiles, snap.infoHash);
      if (ok) {
        m.notifiedLibrary = true;
        console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}]   bibliothèque notifiée ✓${movedFiles.length === 0 ? " (0 fichier — cibles relâchées vers « manquant »)" : ""}`);
      } else {
        console.warn(`[engine:${this.cfg.id}][${this.cfg.logTag}]   bibliothèque injoignable — retry automatique dans ~15s`);
      }
    }
    // No files matched the episode targets — nothing to import, stop retrying.
    if (movedFiles.length === 0 && m.libraryRef) {
      m.completed = true;
    }
  }

  /**
   * Replaces a download-folder file with a symlink to its library copy —
   * ONLY once that library copy is confirmed present with a matching size.
   * `fsp.cp`/`fsp.link`'s fallback copy inside linkOrCopy() doesn't checksum
   * or size-verify against the source, so without this check a silently
   * incomplete copy (torrent client still flushing the file, a transient
   * I/O hiccup) could get "confirmed" by unlinking the only good copy —
   * exactly the failure mode this function exists to rule out before
   * touching `src` at all. If verification fails, both copies are left in
   * place (safe but not cleaned up) rather than guessing.
   *
   * Returns true only if the swap fully completed as expected (verified +
   * symlinked) — callers MUST treat a false return as "do not assume this
   * file is safe to clean up elsewhere" (see the symlinkVerificationFailed
   * flag set by _import's callers, which gates _cleanupDownloadFolder: that
   * method deletes the whole download folder unconditionally once called,
   * so it must never run while a file this function declined to touch is
   * still sitting there as the only good copy).
   */
  async _swapForSymlink(src, dest) {
    let verified = false;
    try {
      const [s, d] = await Promise.all([fsp.stat(src), fsp.stat(dest)]);
      verified = s.size === d.size;
    } catch {
      verified = false; // stat failing on either side — cannot confirm, do nothing
    }
    if (!verified) {
      console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] skipping cleanup of ${src}: destination copy not verified (size mismatch or unreadable) — leaving both copies in place`);
      return false;
    }
    // Link under a temporary name first, then rename it over the source: a
    // volume with no symlinks at all (exFAT/FAT32 on a Mac, some NAS shares)
    // fails at symlink() while the source is still whole, instead of after
    // it was already deleted.
    const tmp = `${src}.movviz-link`;
    await fsp.unlink(tmp).catch(() => {});
    const linked = await fsp.symlink(dest, tmp).then(() => fsp.rename(tmp, src)).then(() => true).catch(() => false);
    if (!linked) {
      await fsp.unlink(tmp).catch(() => {});
      console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] symlink swap unavailable for ${src} (volume without symlinks?) — keeping both copies, seeding unaffected`);
    }
    return linked;
  }

  /** Ce torrent attend-il encore que la bibliothèque installe ses fichiers du dossier d'attente ? */
  _incomingStillNeeded(infoHash) {
    for (const rec of [this.meta.get(infoHash), this.importedHistory.get(infoHash)]) {
      if (!rec) continue;
      if (rec.replacementFailure && !rec.replacementFailure.discarded) return true;
      const staged = (rec.movedFiles ?? []).some((f) => f?.stagedFor && String(f.path).includes(INCOMING_DIR_NAME));
      if (staged && rec.notifiedLibrary !== true && !rec.replacementFailure?.discarded) return true;
    }
    return false;
  }

  /**
   * Purge du dossier d'attente : supprime les fichiers qui ont perdu leur
   * destination — import réussi sans que le fichier ait été repris, remplacement
   * abandonné, torrent inconnu du moteur, reste d'un essai interrompu. Un fichier
   * dont l'import est encore en cours (rappel bibliothèque à refaire, réessais de
   * remplacement) n'est jamais touché avant INCOMING_MAX_AGE_MS. Aucun fichier
   * récent (< INCOMING_GRACE_MS) n'est supprimé. Ne sort jamais du dossier d'attente.
   */
  async sweepIncoming({ now = Date.now(), graceMs = INCOMING_GRACE_MS, maxAgeMs = INCOMING_MAX_AGE_MS } = {}) {
    const result = { removed: 0, kept: 0, freedBytes: 0 };
    const root = path.resolve(this.cfg.completedPath, INCOMING_DIR_NAME);
    const groups = await fsp.readdir(root, { withFileTypes: true }).catch(() => null);
    if (!groups) return result;
    for (const group of groups) {
      const dir = path.join(root, group.name);
      if (!group.isDirectory()) continue;
      const needed = this._incomingStillNeeded(group.name);
      for (const file of await listFiles(dir)) {
        const resolved = path.resolve(file);
        if (!resolved.startsWith(root + path.sep)) continue;
        const st = await fsp.lstat(resolved).catch(() => null);
        if (!st) continue;
        const age = now - Math.max(st.mtimeMs, st.ctimeMs);
        if (age < graceMs || (needed && age < maxAgeMs)) { result.kept++; continue; }
        if (await fsp.unlink(resolved).then(() => true).catch(() => false)) {
          result.removed++;
          result.freedBytes += st.size;
        } else result.kept++;
      }
      if (!needed) await pruneEmptyDirs(dir, root);
    }
    if (result.removed > 0) {
      console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] dossier d'attente purgé : ${result.removed} fichier(s) orphelin(s), ${fmtSize(result.freedBytes)} libérés`);
    }
    return result;
  }

  /** Stop sharing, then delete only this download's uninstalled source files (never the library's file). */
  async _abandonRefusedReplacement(infoHash, rec) {
    const snap = (() => { try { return this._clientSnapshot(infoHash); } catch { return { files: (rec.movedFiles ?? []).map(file => ({ path: file.originalPath })) }; } })();
    const removed = await this._clientRemove(infoHash, false).catch(() => false);
    if (removed || !this._clientGet(infoHash)) {
      await this._cleanupReplacementSource(snap, rec.movedFiles);
      await this._dropCachedTorrentFile?.(infoHash);
    }
  }

  async _cleanupReplacementSource(snap, movedFiles = []) {
    const root = path.resolve(this.cfg.downloadPath), library = path.resolve(this.cfg.completedPath);
    for (const file of [...(snap?.files ?? []), ...movedFiles.map(file => ({ path: file.originalPath }))]) {
      if (!file.path) continue;
      const candidate = path.resolve(root, file.path), relative = path.relative(root, candidate), libraryRelative = path.relative(library, candidate);
      if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || !libraryRelative || (!libraryRelative.startsWith("..") && !path.isAbsolute(libraryRelative))) continue;
      await fsp.unlink(candidate).catch(() => {});
      // Remove only empty parents of this file, never the download root or other contents.
      let folder = path.dirname(candidate);
      while (folder !== root && folder.startsWith(root + path.sep)) {
        try { await fsp.rmdir(folder); } catch { break; }
        folder = path.dirname(folder);
      }
    }
  }

  /**
   * Adopte comme importé un torrent dont la bibliothèque possède déjà les
   * fichiers (même infoHash, fichiers présents sur le disque) alors que le
   * moteur n'a pas pu faire son propre import — typiquement parce que la
   * source a été déplacée dans la bibliothèque par la récupération des
   * téléchargements. Le torrent quitte le client (sans rien supprimer) et
   * devient une entrée « terminée » : plus de carte bloquée, plus de
   * re-téléchargement d'une source qui n'existe plus. Tant que la source est
   * intacte, rien n'est fait : c'est l'import normal qui s'en charge.
   */
  async _adoptLibraryImport(infoHash) {
    const m = this.meta.get(infoHash);
    if (!m?.libraryRef || m.completed || m.adoptInFlight) return false;
    if (m.lastAdoptAttempt && Date.now() - m.lastAdoptAttempt < ADOPT_RETRY_MS) return false;
    m.lastAdoptAttempt = Date.now();
    m.adoptInFlight = true;
    try {
      const snap = (() => { try { return this._clientSnapshot(infoHash); } catch { return null; } })();
      const videos = (snap?.files ?? []).filter((f) => f.selected !== false && (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name)));
      if (videos.length) {
        const intact = await Promise.all(videos.map((f) => fsp.stat(path.isAbsolute(f.path) ? f.path : path.join(this.cfg.downloadPath, f.path))
          .then((st) => st.isFile() && st.size === f.length).catch(() => false)));
        if (intact.every(Boolean)) return false;
      }
      const res = await fetch(`${WEB_CALLBACK_URL}/api/library/imported-files`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-movviz-token": ENGINE_TOKEN },
        body: JSON.stringify({ libraryRef: m.libraryRef, infoHash }),
      });
      if (!res.ok) return false;
      const { files } = await res.json().catch(() => ({ files: [] }));
      if (!Array.isArray(files) || files.length === 0) return false;
      if (this.meta.get(infoHash) !== m || m.completed || m.processing || m.finishing) return false;
      const movedFiles = files.map((f) => ({ path: f.path, size: f.size ?? null, season: f.season ?? null, episode: f.episode ?? null, quality: null, resolution: null }));
      m.movedFiles = movedFiles;
      m.movedTo = movedFiles[0].path;
      m.notifiedLibrary = true;
      m.completed = true;
      m.completedAt ??= Date.now();
      m.importError = null;
      m.importRetryAt = null;
      m.stalled = false;
      m.queued = false;
      m.finishing = true;
      this.importedHistory.set(infoHash, {
        infoHash, magnetURI: snap?.magnetURI ?? m.magnetURI ?? null, name: snap?.name ?? m.title ?? infoHash,
        size: snap?.length ?? 0, movedTo: m.movedTo, addedAt: m.addedAt, completedAt: m.completedAt,
        libraryRef: m.libraryRef, title: m.title ?? null, year: m.year ?? null,
        episodeTarget: m.episodeTarget ?? null, episodeTargets: m.episodeTargets ?? null,
        notifiedLibrary: true, movedFiles: movedFiles.map((f) => ({ ...f })),
      });
      await Promise.resolve(this._clientRemove(infoHash, false)).catch(() => false);
      this.meta.delete(infoHash);
      console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}] ${snap?.name ?? infoHash} : fichiers déjà dans la bibliothèque (${movedFiles.length}) — adopté comme importé`);
      this.reconcileQueue();
      this.onChange();
      return true;
    } finally {
      m.adoptInFlight = false;
    }
  }

  async _notifyLibrary(libraryRef, files, infoHash) {
    try {
      const res = await fetch(`${WEB_CALLBACK_URL}/api/library/import`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-movviz-token": ENGINE_TOKEN },
        body: JSON.stringify({ libraryRef, category: this.cfg.category, files, infoHash }),
      });
      const m = this.meta.get(infoHash);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (body.error === "replacement_refused" && body.replacementFailure && m) {
          m.replacementFailure = body.replacementFailure;
          m.seeding = false;
          m.completed = false;
          const history = this.importedHistory.get(infoHash);
          if (history) history.replacementFailure = m.replacementFailure;
          if (m.replacementFailure.discarded) {
            const snap = (() => { try { return this._clientSnapshot(infoHash); } catch { return { files: (m.movedFiles ?? []).map(file => ({ path: file.originalPath })) }; } })();
            // Stop sharing before removing only this download's uninstalled source files.
            const removed = await this._clientRemove(infoHash, false).catch(() => false);
            if (removed || !this._clientGet(infoHash)) {
              await this._cleanupReplacementSource(snap, m.movedFiles);
              await this._dropCachedTorrentFile?.(infoHash);
            }
            const record = this.importedHistory.get(infoHash) ?? { infoHash, name: m.title ?? snap?.name ?? infoHash, size: snap?.length ?? 0, libraryRef, addedAt: m.addedAt, completedAt: Date.now() };
            this.importedHistory.set(infoHash, { ...record, replacementFailure: m.replacementFailure });
            this.emitActivity("failed", {
              media: { id: libraryRef.split(":")[1], title: m.title ?? snap?.name ?? infoHash, type: this.cfg.category, href: "#" },
              failure: { code: "import_failed", message: `Remplacement impossible : ${{ fileInUse: "fichier utilisé", nameOccupied: "nom déjà occupé", incomplete: "fichier incomplet", unavailable: "fichier inaccessible" }[m.replacementFailure.reason] ?? "fichier inaccessible"}. Après 3 nouvelles tentatives : nouveau supprimé, ancien conservé.` },
              metadata: { libraryRef },
            });
          }
          this.onChange();
        }
        console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] library import callback failed: HTTP ${res.status}`);
        return false;
      }
      const result = await res.json().catch(() => ({}));
      // The library may rename a collision file once replacement succeeds.
      // Persist its final path, never the temporary pre-replacement location.
      const history = this.importedHistory.get(infoHash);
      if (m) m.notifiedLibrary = true;
      if (history) history.notifiedLibrary = true;
      for (const changed of result.seedPaths ?? []) {
        if (typeof changed.from !== "string" || typeof changed.to !== "string") continue;
        for (const list of [files, m?.movedFiles, history?.movedFiles]) {
          for (const file of list ?? []) if (file.path === changed.from) file.path = changed.to;
        }
        if (history?.movedTo === changed.from) history.movedTo = changed.to;
        if (m?.movedTo === changed.from) m.movedTo = changed.to;
      }
      if (m?.replacementFailure) {
        const snap = (() => { try { return this._clientSnapshot(infoHash); } catch { return { files: (m.movedFiles ?? []).map(file => ({ path: file.originalPath })) }; } })();
        if (snap) await this._cleanupReplacementSource(snap, m.movedFiles);
      }
      if (m) delete m.replacementFailure;
      if (history) delete history.replacementFailure;
      this.onChange();
      return true;
    } catch (e) {
      console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] library import callback unreachable:`, e.message);
      return false;
    }
  }

  async _finish(snap, alreadyImported) {
    const m = this.meta.get(snap.infoHash);
    if (!m) return;
    m.completed = true;
    m.completedAt ??= Date.now();

    let importOk = false;
    if (!alreadyImported && this.cfg.autoMoveOnComplete) {
      try {
        await this._import(snap, movePath);
        importOk = true;
      } catch (e) {
        // Unlike onComplete's linkOrCopy path (which used to retry this
        // forever with no backoff — see IMPORT_MAX_RETRIES), this path
        // (movePath, seedRatio<=0) already only runs once: m.completed is
        // set unconditionally above regardless of outcome, so onComplete's
        // own guard prevents a retry loop here. But a failure was
        // previously ONLY a console.error with no emitActivity call at
        // all — silent from the user's point of view, no bell/webhook, no
        // visible reason the torrent never showed up in the library.
        console.error(`[engine:${this.cfg.id}][${this.cfg.logTag}] move failed:`, e.message);
        this.emitActivity("failed", {
          media: {
            id: m.libraryRef?.split(":")[1] ?? snap.infoHash,
            title: m.title ?? snap.name ?? "Inconnu",
            type: this.cfg.category,
            href: m.libraryRef ? `/title/${this.cfg.category}/${m.year ?? ""}` : "#",
          },
          failure: { code: "import_failed", message: e.message ?? "Échec du déplacement des fichiers" },
          metadata: { libraryRef: m.libraryRef ?? undefined },
        });
      }
    } else {
      importOk = true;
    }

    // Only delete the download folder if the import/move succeeded — otherwise
    // the original files are still needed in the download directory. Also
    // gated on !m.symlinkVerificationFailed for the same reason as the other
    // _cleanupDownloadFolder call site in onComplete() above — this branch
    // is reached both for path A (movePath, where the flag is never set)
    // and for a retried linkOrCopy import (alreadyImported=true, where it
    // can be). ALSO gated on !m.hasUnmatchedFiles — see the matching guard
    // in onComplete() above for why.
    if (importOk && !m.replacementFailure && this.cfg.autoMoveOnComplete && snap.name && !m.symlinkVerificationFailed && !m.hasUnmatchedFiles) {
      await this._cleanupDownloadFolder(snap);
    }

    if (!this.importedHistory.has(snap.infoHash)) {
      this.importedHistory.set(snap.infoHash, {
        infoHash: snap.infoHash, magnetURI: snap.magnetURI ?? null, name: snap.name,
        size: snap.length, movedTo: m.movedTo ?? path.join(this.cfg.downloadPath, snap.name),
        addedAt: m.addedAt, completedAt: m.completedAt, libraryRef: m.libraryRef ?? null,
        title: m.title ?? null, year: m.year ?? null,
      });
    }

    // Metainfo is retained until the user removes the history entry, for reseeding.
    this.reconcileQueue();
    this.onChange();
  }

  // Extracted from _finish so it can also be invoked directly from
  // onComplete's first-time-import success branch (linkOrCopy / seedRatio>0
  // path) — that path never gets a SECOND onComplete() call to reach this
  // cleanup via _finish, since m.completed is already set on the first call
  // and tick() skips completed torrents from then on; see onComplete.
  async _cleanupDownloadFolder(snap) {
    const safeName = snap.name.replace(/[/\\:]/g, "_").replace(/\.\.+/g, "_");
    const cleanupTarget = path.join(this.cfg.downloadPath, safeName);
    const resolved = path.resolve(cleanupTarget);
    if (resolved.startsWith(path.resolve(this.cfg.downloadPath)) && resolved !== path.resolve(this.cfg.downloadPath)) {
      try { await fsp.rm(resolved, { recursive: true, force: true }); } catch {}
      console.log(`[engine:${this.cfg.id}][${this.cfg.logTag}]   download nettoyé: ${safeName}`);
    }
    // Also cleanup individual files — for flat torrents the directory cleanup
    // above may miss them because snap.name doesn't include the file extension.
    for (const f of (snap.files ?? [])) {
      const fp = f.path ? (path.isAbsolute(f.path) ? f.path : path.join(this.cfg.downloadPath, f.path)) : null;
      if (fp && path.resolve(fp).startsWith(path.resolve(this.cfg.downloadPath))) {
        try { await fsp.unlink(fp); } catch {}
      }
    }
    // Remove subdirectories left behind — if a dir contains no video files
    // (only .torrent, .nfo, .txt, etc.), it's safe to delete entirely.
    try {
      const dlPath = path.resolve(this.cfg.downloadPath);
      const entries = await fsp.readdir(dlPath, { withFileTypes: true });
      for (const e of entries) {
        if (e.isDirectory()) {
          const dp = path.join(dlPath, e.name);
          try {
            const contents = await fsp.readdir(dp, { withFileTypes: true, recursive: true });
            const hasVideo = contents.some((c) => c.isFile() && (VIDEO_EXT_RE.test(c.name) && !isAppleDouble(c.name)));
            if (!hasVideo) await fsp.rm(dp, { recursive: true, force: true });
            else try { await fsp.rmdir(dp); } catch {}
          } catch { try { await fsp.rmdir(dp); } catch {} }
        }
      }
    } catch {}
  }

  // ─── Episode matching (shared) ───────────────────────────────────────────

  _seasonFromPath(filePath) {
    const dirs = path.dirname(filePath).split(/[\\/]/);
    for (const d of dirs) {
      // "Specials" carries no digit at all — recognized by name, mapped
      // straight to season 0, same convention as scanSeriesDiskStructure.
      if (/^specials?$/i.test(d.trim())) return 0;
      const m = d.match(/\bS(\d{1,2})\b/i);
      if (m) return parseInt(m[1], 10);
      const seasonWords = ["season", "saison", "staffel", "seizoen", "temporada", "stagione"];
      for (const word of seasonWords) {
        const re = new RegExp(`\\b${word}\\D*(\\d{1,2})\\b`, "i");
        const wm = d.match(re);
        if (wm) return parseInt(wm[1], 10);
      }
    }
    return null;
  }

  /** Episode number of a season-less file name, ignoring resolution, codec,
   * year, audio layout and release-group tokens. null when nothing credible. */
  _bareEpisodeNumber(name) {
    if (isEpisodeRangeCompilation(name)) return null;
    const clean = stripTechnicalNumbers(name);
    const m = clean.match(/(?:^|[\s._\-\]\)#])(\d{1,3})(?=$|[\s._\-\[\(])/);
    return m ? parseInt(m[1], 10) : null;
  }

  /** Pack sans saison ni épisode dans ses noms de fichiers (« 002 Le Chat et La Souris.mkv ») dont les
   *  cibles portent un titre : appariement par TITRE (voir episodeTitleMatch.mjs), jamais par numéro,
   *  qui ne suit pas la numérotation TMDb. null quand le mode ne s'applique pas. */
  _titleAssignment(files, targets) {
    if (!Array.isArray(files) || !files.length || !Array.isArray(targets)) return null;
    return assignFilesByTitle(files, targets, (f) => {
      if (kaamelottLongEpisode(f.name) != null) return false;
      const info = parseRelease(f.name);
      return info.season == null && info.episode == null;
    });
  }

  _matchesEpisode(f, target, allTargets = [], titleMap = null) {
    const kaamelottEpisode = kaamelottLongEpisode(f.name);
    if (kaamelottEpisode != null) return target.season === 5 && target.episode === kaamelottEpisode;
    // A Fan-Kai pack files its parts by saga (« Saison 2/[Johker] Bleach
    // Yabaï - 05 - … ») but numbers them straight through, and the fan
    // version's fiche holds them all in season 1: the number decides, never
    // the folder. Only for such a fiche's targets (season 1, no absolute
    // numbering) — any other grab reads the file exactly as before.
    if (targetsLookLikeFanVersion(allTargets.length ? allTargets : [target])) {
      const part = fankaiPartNumber(f.name);
      if (part != null) return target.season === 1 && target.episode === part;
    }
    const info = parseRelease(f.name);
    // Fichier de pack « à titres » : seul son titre décide (un fichier non apparié reste non apparié,
    // plutôt que rangé sous un autre épisode à cause de sa position dans le pack).
    if (titleMap && info.season == null && info.episode == null && (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name))) {
      const assigned = titleMap.get(f.path ?? f.name);
      return !!assigned && assigned.season === target.season && assigned.episode === target.episode;
    }
    // Absolutely numbered packs (Bleach: 366 episodes, no season) are filed by
    // the target's absolute number — a local number would match one episode
    // in every season at once, or none past the first season's length.
    if (target.absolute != null) {
      if (info.season === 1 && info.episode != null && info.episode <= 366) {
        const end = info.episodeEnd ?? info.episode;
        if (target.absolute >= info.episode && target.absolute <= end) return true;
      }
      if (info.season == null || info.episode == null) {
        const pathSeason = this._seasonFromPath(f.path);
        if (pathSeason == null) {
          const n = info.season == null ? (info.episode ?? this._bareEpisodeNumber(f.name)) : null;
          if (n != null && n > 0 && n <= 366) return n === target.absolute;
          return false;
        }
        // A season folder holding absolute numbers (e.g. "Saison 02" with
        // episodes 21-40): when that season has no local episode with this
        // number, the number is the absolute index.
        const m = info.season == null ? (info.episode ?? this._bareEpisodeNumber(f.name)) : null;
        if (m != null && m === target.absolute && !allTargets.some((t) => t.season === pathSeason && t.episode === m)) return true;
      }
    }
    if (info.season === target.season && info.episode === target.episode) return true;
    if (info.season === target.season && info.episode != null && info.episodeEnd != null &&
        target.episode >= info.episode && target.episode <= info.episodeEnd) return true;
    if (info.season == null || info.episode == null) {
      const pathSeason = this._seasonFromPath(f.path);
      // Neither the filename nor the containing folder carries a season at
      // all — a single-file torrent (numbered-episode-title fansub release,
      // e.g. "02 - Le donjon evolue.mkv") lands directly under the download
      // root with no wrapping folder, so there's no path to read a season
      // from either. Confirmed live: this silently dropped a fully-completed
      // download back to "missing" every time. The grab itself already knows
      // which season this target belongs to — that's what was searched for —
      // so trust it instead of demanding independent folder confirmation
      // that simply can't exist for this release shape, and fall back to the
      // same embedded-episode-number heuristic used below.
      if (pathSeason == null && info.season == null) {
        return looseEpisodeNumbers(f.name).includes(target.episode);
      }
      if (pathSeason == null) return false;
      if (pathSeason !== target.season) return false;
      if (info.season == null && info.episode === target.episode) return true;
      if (info.season == null && info.episode == null) {
        if (looseEpisodeNumbers(f.name).includes(target.episode)) return true;
      }
    }
    return false;
  }

  _selectEpisodeFiles(handle, meta) {
    const targets = episodeTargetsOf(meta);
    if (targets.length === 0 || !handle.files?.length) return;
    const fanVersion = targetsLookLikeFanVersion(targets);

    // An automatic whole-series pack can safely be rejected only when every
    // video has explicit episode coordinates and none covers a target.
    if (!fanVersion && meta.rejectMissingSeriesPack && !meta.completed && !meta.movedFiles) {
      const videos = handle.files.filter((f) => (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name)));
      const parsed = videos.map((f) => parseRelease(f.name));
      if (videos.length && !videos.some((f) => kaamelottLongEpisode(f.name) != null) && parsed.every((p) => p.season != null && p.episode != null) &&
          !parsed.some((p) => targets.some((t) => p.season === t.season && t.episode >= p.episode && t.episode <= (p.episodeEnd ?? p.episode)))) {
        meta.missingSeriesPack = true;
        return;
      }
    }
    const matches = [];
    const titleMap = this._titleAssignment(handle.files, targets);
    handle.files.forEach((f, i) => {
      if (fanVersion && !(VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name))) return;
      if (isForeignFranchiseFile(f.path ?? f.name, meta.title)) return;
      for (const target of targets) {
        if (this._matchesEpisode(f, target, targets, titleMap)) { matches.push(i); break; }
      }
    });

    const numberedFanPack = fanVersion && handle.files.some((file) => (VIDEO_EXT_RE.test(file.name) && !isAppleDouble(file.name)) && fankaiPartNumber(file.name) != null);
    if (matches.length === 0 && targets.length === 1 && !titleMap && !numberedFanPack) {
      const target = targets[0];
      let ctxSeason = parseRelease(handle.name).season;
      if (ctxSeason == null) {
        for (const f of handle.files) {
          ctxSeason = parseRelease(f.name).season;
          if (ctxSeason != null) break;
        }
      }
      if ((ctxSeason ?? target.season) === target.season) {
        handle.files.forEach((f, i) => {
          if (matches.includes(i)) return;
          if (parseRelease(f.name).season != null) return;
          const nums = [...f.name.replace(VIDEO_EXT_RE, "").matchAll(/(\d+)/g)];
          for (const n of nums) {
            if (parseInt(n[1], 10) === target.episode) { matches.push(i); return; }
          }
        });
      }
      if (matches.length === 0 && target.episode <= handle.files.length) {
        const sorted = handle.files.map((f, i) => ({ index: i, name: f.name })).sort((a, b) => a.name.localeCompare(b.name));
        matches.push(sorted[target.episode - 1].index);
      }
    }

    if (matches.length === 0) {
      // Aucun fichier du pack ne correspond aux épisodes voulus. Tout est déjà désélectionné :
      // sans ce rejet le torrent resterait à 0 octet pour toujours en gardant son slot.
      // On l'écarte (les métadonnées suffisent, rien n'a été téléchargé) et le web cherche une autre release.
      if (meta.rejectMissingSeriesPack && !meta.completed && !meta.movedFiles && handle.files.some((f) => (VIDEO_EXT_RE.test(f.name) && !isAppleDouble(f.name)))) {
        meta.missingSeriesPack = true;
      }
      return;
    }
    const matchSet = new Set(matches);
    meta.selectedFileIndices = matchSet;
    this._clientSelectFiles(handle, matchSet);
  }

  _isDone(t) {
    if (t.done) return true;
    const m = this.meta.get(t.infoHash);
    if (!m?.selectedFileIndices || !t.files) return false;
    return [...m.selectedFileIndices].every((i) => t.files[i]?.done);
  }

  // ─── Stall detection (règle produit : 2 min sans activité → "blocked") ─

  /**
   * Règle produit : un torrent sans mouvement pendant 2 minutes passe en
   * catégorie "blocked" — il ne consomme plus de slot dans la file (ne bloque
   * plus les autres). S'il se débloque, il se remet EN DERNIER dans la file.
   * Détection pilotée par tick() (5 s) :
   * `lastActivityAt` est réarmé uniquement à partir de 20 octets/s,
   * ce qui couvre aussi le cycle stall → recovery → re-stall.
   */
  _checkStall(t) {
    const m = this.meta.get(t.infoHash);
    if (!m) return;
    const now = Date.now();
    const downloaded = t.downloaded ?? 0;
    const complete = m.completed || m.seeding || this._isDone(t) || (Number(t.length) > 0 && Number(downloaded) >= Number(t.length));
    if (complete && m.stalled) {
      m.stalled = false;
      m.stalledAt = null;
      m.queued = false;
      this.reconcileQueue();
      this.onChange();
    }
    // Hash verification after a restart shows no download activity — not a
    // stall. Time paused, queued or verifying must not count as inactivity.
    if (complete || m.userPaused || m.finishing || t.verifying || m.verifying || (m.queued && !m.stalled)) {
      m.lastActivityAt = now;
      m.lastActivitySampleAt = now;
      m.lastDownloaded = downloaded;
      return;
    }
    const speed = t.downloadSpeed ?? 0;
    const elapsed = now - (m.lastActivitySampleAt ?? now);
    const measuredSpeed = elapsed > 0 ? Math.max(0, downloaded - (m.lastDownloaded ?? downloaded)) * 1000 / elapsed : 0;
    // Update every sample, including trickle traffic: accumulating tiny
    // deltas until they exceed 20 bytes would falsely count them as progress.
    m.lastDownloaded = downloaded;
    m.lastActivitySampleAt = now;
    if (speed >= MIN_ACTIVE_BYTES_PER_SECOND || measuredSpeed >= MIN_ACTIVE_BYTES_PER_SECOND) {
      if (m.stalled) {
        this._recoverFromStall(t.infoHash);
        return;
      }
      m.lastActivityAt = now;
      return;
    }
    // En attente de slot (pausé par le moteur) → jamais "blocked" (faux positif).
    if (m.queued) return;
    if (!m.lastActivityAt) {
      m.lastActivityAt = now;
      return;
    }
    if (now - m.lastActivityAt >= STALL_MS && !m.stalled) {
      m.stalled = true;
      m.stalledAt = now;
      m.queued = true; // ne consomme plus de slot
      this.reconcileQueue();
      this.onChange();
    }
  }

  /**
   * Un torrent "blocked" a repris du téléchargement : il est remis EN DERNIER
   * dans la file (dequeuedAt = clé de tri primaire, pause côté client, queued
   * reste true — il ne reprend qu'après tous les autres torrents).
   */
  _recoverFromStall(infoHash) {
    const m = this.meta.get(infoHash);
    if (!m?.stalled) return;
    m.stalled = false;
    m.stalledAt = null;
    m.dequeuedAt = Date.now();
    m.queued = true;
    m.lastActivityAt = Date.now();
    // Le torrent débloqué est remis dans la file (queued=true) : tant qu'un
    // slot est libre il reprend via reconcileQueue. La pause n'est posée que
    // si maxActive > 0 — avec maxActive=0 reconcileQueue retourne tôt sans
    // jamais reprendre un torrent pausé, une pause y créerait un blocage
    // permanent.
    if ((this.cfg.maxActive || 0) > 0) {
      Promise.resolve(this._clientPause(infoHash)).catch(() => {});
    }
    this.reconcileQueue();
    this.onChange();
  }
}
