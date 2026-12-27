/**
 * Next.js instrumentation hook. `register()` runs exactly once when the server
 * process starts — the ideal place to boot the download engine so that, on a
 * machine reboot, the service starts the web app AND brings the auto-start
 * download instances online in a single chain.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { CONFIG_DIR } = await import("@/lib/auth/store");
    const { recoverInterruptedResets } = await import("@/lib/system/resetStores");
    recoverInterruptedResets(CONFIG_DIR);
    // Phase 0 gate – prouver quel build tourne (§2)
    try {
      const { startupLogLine } = await import("@/lib/system");
      const line = startupLogLine();
      console.log(line);
      const { recordSearchLog } = await import("@/lib/diagnostic/searchLog");
      recordSearchLog("info", "movviz.startup", line);
    } catch { /* best-effort */ }

    const { startEventLoopMonitor } = await import("@/lib/eventLoopMonitor");
    startEventLoopMonitor();

    // Diagnostic des gels : horloge de 100 ms permanente (gels hors tâche compris) et pauses
    // du ramasse-miettes ; les incidents ≥ 1 s vont aussi dans perf-incidents.jsonl.
    const { startBlockWatch, startGcWatch } = await import("@/lib/blockProbe");
    startBlockWatch();
    startGcWatch();

    // Mesure du démarrage (blockProbe.ts) : chaque étape chronométrée, et tout
    // gel ≥ 500 ms des 2 premières minutes noté avec ce qui tournait alors —
    // un gel de 11 s au démarrage restait inexpliqué (2026-09-24).
    const { openBlockWindow, measureBlocking, beginOp } = await import("@/lib/blockProbe");
    const { recordSearchLog: logBootPhase } = await import("@/lib/diagnostic/searchLog");
    const bootWatch = openBlockWindow("démarrage (2 premières minutes)");
    setTimeout(() => {
      const { maxBlockMs } = bootWatch.end();
      logBootPhase("info", "boot.watch", `2 premières minutes : pire gel ${maxBlockMs} ms (détail : /api/perf → blocks)`, maxBlockMs);
    }, 120_000).unref();
    const phase = async <T,>(label: string, fn: () => Promise<T> | T): Promise<T> => {
      const { value, maxBlockMs, durationMs } = await measureBlocking(`démarrage : ${label}`, async () => fn(), 500);
      logBootPhase("info", "boot.phase", `${label} : ${durationMs} ms, pire gel ${maxBlockMs} ms`, durationMs);
      return value;
    };

    const { recordPerf, perfLabel } = await import("@/lib/perf");

    // Time every OUTBOUND fetch the server makes (TMDb, Plex, indexers,
    // engine…) — hidden latency in an API route almost always turns out to
    // be one of these. Guarded against double-patching on dev hot reload.
    const g = globalThis as typeof globalThis & { __movvizFetchPatched?: boolean };
    if (!g.__movvizFetchPatched) {
      g.__movvizFetchPatched = true;
      const origFetch = globalThis.fetch;
      globalThis.fetch = async (input, init) => {
        const url =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const start = performance.now();
        // Appel en attente = visible dans les gels (« en attente de tel indexeur depuis 40 s »).
        const endOp = beginOp(`fetch ${perfLabel(url)}`, "net");
        try {
          const res = await origFetch(input, init);
          recordPerf({
            t: Date.now(),
            kind: "outbound",
            label: perfLabel(url),
            ms: Math.round(performance.now() - start),
            status: res.status,
          });
          return res;
        } catch (e) {
          recordPerf({
            t: Date.now(),
            kind: "outbound",
            label: perfLabel(url),
            ms: Math.round(performance.now() - start),
            status: null,
          });
          throw e;
        } finally {
          endOp();
        }
      };
    }

    const { reconcileStaleSearches } = await import("@/lib/library/reconcileStaleSearches");
    await phase("recherches interrompues", () => reconcileStaleSearches());

    // Anthologie Plex (Monster) : les fichiers importés avant la règle sont
    // rangés une fois, 3 minutes après le démarrage (hors du chemin critique ;
    // aucune tâche pendant les 3 premières minutes, voir scheduler/engine.ts).
    setTimeout(() => {
      void import("@/lib/library/anthology")
        .then(async ({ relocateAllAnthologies }) => {
          if (await relocateAllAnthologies()) {
            const { refreshPlexLibraryFor } = await import("@/lib/plex/librarySync");
            await refreshPlexLibraryFor("tv");
          }
        })
        .catch(() => {});
    }, 3 * 60_000).unref?.();

    // Réparation unique des faux « Ajouts récents » du 5 novembre 2026, 3 minutes après le démarrage (hors du chemin critique).
    setTimeout(() => {
      void import("@/lib/library/repairRecentAdditions")
        .then(({ repairFalseRecentAdditionsOnce }) => repairFalseRecentAdditionsOnce())
        .catch(() => {});
    }, 3 * 60_000).unref?.();

    // macOS : l'installateur lit ici si macOS a accordé l'accès complet au disque à
    // Movviz (lui-même ne peut pas le tester : un test lancé du Terminal hérite des
    // droits du Terminal). Rien sur les autres systèmes.
    if (process.platform === "darwin") {
      void import("@/lib/system/macDisk").then(({ writeMacPermissionStatus }) => writeMacPermissionStatus(CONFIG_DIR)).catch(() => {});
    }

    // Recensement des structures en mémoire toutes les 30 min (lu dans /api/perf) : ce qui grossit.
    void import("@/lib/memoryCensus").then(({ startMemoryCensus }) => startMemoryCensus()).catch(() => {});

    // Réparation unique : épisodes liés au fichier d'un autre épisode par un pack dont chaque fichier
    // portait la plage du torrent (S01E10-E19). Aucun fichier n'est supprimé, seuls ces liens sont retirés.
    setTimeout(() => {
      void import("@/lib/library/repairSharedFileLinks")
        .then(({ repairSharedFileLinksOnce }) => repairSharedFileLinksOnce())
        .catch((err) => console.error("[repairSharedFileLinks]", err));
    }, 30_000).unref?.();

    // Réparation unique : fichiers détachés de leur série par la resynchronisation automatique (nuit du 2026-11-16).
    // Très tôt (20 s) : avant que les recherches automatiques ne prennent ces épisodes pour des manquants.
    setTimeout(() => {
      void (async () => {
        const { restoreLostResyncFilesOnce, unlinkedSnapshotPlexKeys } = await import("@/lib/library/restoreLostResyncFiles");
        // Files only Plex can reach: Plex itself says which episodes it still holds
        // (strictly — an unreachable Plex confirms nothing, and nothing is restored on its word).
        let plexKnown = new Set<string>();
        try {
          const keys = unlinkedSnapshotPlexKeys();
          const { plexConfigured, loadPlexConfig } = await import("@/lib/plex/store");
          if (keys.length > 0 && plexConfigured()) {
            const cfg = loadPlexConfig();
            if (cfg.adminToken) {
              const { getEpisodeIdentities } = await import("@/lib/plex/client");
              plexKnown = new Set((await getEpisodeIdentities(cfg, cfg.adminToken, keys)).keys());
            }
          }
        } catch { /* Plex is optional: files readable on disk are still restored */ }
        restoreLostResyncFilesOnce(plexKnown);
      })().catch((err) => console.error("[restoreLostResyncFiles]", err));
    }, 20_000).unref?.();

    // Réparation unique : saisons 0 retirées par la resynchronisation TVDB de la v1.28.147 (épisodes spéciaux désactivés).
    setTimeout(() => {
      void import("@/lib/library/restoreResyncSpecials")
        .then(({ restoreResyncSpecialsOnce }) => restoreResyncSpecialsOnce())
        .catch(() => {});
    }, 2 * 60_000).unref?.();

    // Un épisode qui devient disponible (téléchargé, déposé dans le dossier, importé de Plex) fait recharger
    // aussitôt son titre et son synopsis depuis TMDb.
    const { registerEpisodeMetaListener } = await import("@/lib/library/episodeMeta");
    registerEpisodeMetaListener();

    const { bootstrapEngine } = await import("@/lib/engine/bootstrap");
    await phase("moteur de téléchargement", () => bootstrapEngine());

    const { bootstrapResolver } = await import("@/lib/resolver/bootstrap");
    await phase("résolveur", () => bootstrapResolver());

    // Seed the RSS cache on boot so searches work immediately instead of
    // returning nothing until the first scheduled refresh (every 6h).
    // This runs BEFORE startScheduler so the cache is warm before any
    // scheduler task (which may also call refreshRssCache) fires.
    // Rate limits are cleared both before and after: at boot there are
    // never stale limits (in-memory only, wiped on restart), but if this
    // refresh itself gets 429'd it must not lock out the indexer for the
    // next 10 minutes — the cooldown would make every subsequent RSS scan
    // (and therefore every search) useless until it expires.
    const { clearAllRateLimits } = await import("@/lib/indexers/rateLimit");
    clearAllRateLimits();
    const { refreshRssCache: bootRefreshRss } = await import("@/lib/indexers/rssCache");
    const { recordSearchLog: logBoot } = await import("@/lib/diagnostic/searchLog");
    const bootResult = await phase("cache RSS", () => bootRefreshRss()).catch((e: unknown) => {
      logBoot("error", "boot.rss_refresh_failed", `Refresh boot échoué: ${(e as Error)?.message ?? e}`);
      return null;
    });
    if (bootResult) {
      logBoot("info", "boot.rss_refresh_done", `Cache RSS amorcé au boot: ${bootResult.fetched} release(s)`);
    }
    clearAllRateLimits();

    // Movie files a Plex resync re-dated to « now » get their real arrival
    // back: in the background, the boot never waits for it.
    setTimeout(() => { void import("@/lib/library/arrivalRepair").then((m) => m.repairRedatedArrivals()).catch(() => 0); }, 120_000);

    // Dates of Plex views stored in seconds by the old history parsing
    // (« vu le » in 1970): repaired once, before any sync runs. Idempotent.
    await phase("dates des vues Plex", async () => {
      const { repairSecondTimestamps } = await import("@/lib/plex/watchStore");
      const { repairSecondTimestampsInContext } = await import("@/lib/userContext/watchBridge");
      const repaired = repairSecondTimestamps() + repairSecondTimestampsInContext();
      if (repaired > 0) logBootPhase("info", "plex.dates", `${repaired} dates de vues Plex converties de secondes en millisecondes`);
    }).catch(() => {});

    await phase("saisons en version longue", async () => {
      const { repairLongCutSeasons } = await import("@/lib/library/episodeSync");
      const repaired = await repairLongCutSeasons();
      if (repaired > 0) logBootPhase("info", "library.longCut", `${repaired} série(s) ramenée(s) à leur version longue`);
    }).catch(() => {});

    // Alignement unique sur les réglages de référence (marqueur : une seule fois),
    // avant le planificateur pour qu'il démarre déjà avec les bonnes tâches.
    await phase("réglages de référence", async () => {
      const { applyReferenceSettingsOnce, applyReferencePlaybackOnce } = await import("@/lib/setup/referenceSettingsSync");
      if (applyReferenceSettingsOnce()) logBootPhase("info", "settings.reference", "Réglages alignés sur la référence (une seule fois)");
      if (applyReferencePlaybackOnce()) logBootPhase("info", "settings.reference", "Réglages de lecture alignés sur la référence (une seule fois)");
    }).catch(() => {});

    const { startScheduler } = await import("@/lib/scheduler/engine");
    await phase("planificateur", () => startScheduler());

    // Real gap found during the playback engine audit (TODO_POST_MOTEUR_LECTURE.md
    // §5): neither ffmpeg engine (Plex remux, local) had a process-exit
    // cleanup hook — a container restart/redeploy left any in-flight ffmpeg
    // child process running orphaned, still holding the source file open
    // and burning CPU on hardware that (per the DS923+ investigation,
    // 2026-08-24) has very little to spare. Best-effort SIGTERM to every
    // tracked session on shutdown; deliberately does NOT call process.exit()
    // itself — that stays Next.js's own responsibility, this only makes sure
    // ffmpeg doesn't outlive it. Guarded against double-registration on dev
    // hot-reload, same pattern as __movvizFetchPatched above.
    const g2 = globalThis as typeof globalThis & { __movvizShutdownHooksInstalled?: boolean };
    if (!g2.__movvizShutdownHooksInstalled) {
      g2.__movvizShutdownHooksInstalled = true;
      const shutdown = async (signal: string) => {
        try {
          const { stopAllTranscoderSessions } = await import("@/lib/playback/engine/transcoderExecutor");
          stopAllTranscoderSessions();
        } catch { /* module not loaded yet — nothing to stop */ }
        try {
          const { stopAllRemuxSessions } = await import("@/lib/playback/ffmpeg/remuxSession");
          stopAllRemuxSessions();
        } catch { /* module not loaded yet — nothing to stop */ }
        console.log(`[shutdown] ${signal} reçu — sessions ffmpeg actives arrêtées`);
        try {
          // ffprobe results kept in memory between two cache writes (mediaProbeCache.ts).
          const { flushMediaProbeCache } = await import("@/lib/playback/engine/mediaProbeCache");
          flushMediaProbeCache();
        } catch { /* module not loaded yet — nothing to write */ }
        try {
          // Data first: every JSON store change still waiting to be written.
          const { prepareJsonShutdown, flushPendingJsonWritesSync } = await import("@/lib/fsJsonCache");
          await prepareJsonShutdown();
          const flushed = flushPendingJsonWritesSync();
          if (flushed) console.log(`[shutdown] ${flushed} fichier(s) de données enregistrés avant l'arrêt`);
        } catch { /* nothing pending */ }
      };
      process.on("SIGTERM", () => void shutdown("SIGTERM"));
      process.on("SIGINT", () => void shutdown("SIGINT"));
    }

    // Transcodage allégé : détection faite d'avance, la fiche d'un titre ne l'attend jamais.
    // Après le démarrage, pour ne pas fausser l'essai d'une puce vidéo sur un serveur occupé.
    setTimeout(() => {
      void import("@/lib/playback/ffmpeg/lightTranscode").then(({ lightTranscodeReady }) => lightTranscodeReady()).catch(() => undefined);
    }, 90_000).unref();

    // Explicit user request (2026-08-24): the server capability benchmark
    // should run automatically right after an update installs, not only
    // when someone remembers to click the manual button in Réglages →
    // Performance. shouldAutoRunBenchmark() compares the last result's
    // recorded app version against the current one — true on first boot
    // ever, or right after ANY version bump, Windows one-click installer or
    // Docker/NAS image re-pull alike (both just end in a fresh process
    // boot). Fire-and-forget: the real encode profiles take a few seconds
    // each on capable hardware but could take much longer on the exact
    // weak servers this benchmark exists for — never block server startup
    // on it.
    //
    // 60s delay before firing — confirmed live on the real production
    // DS923+ (2026-08-24): the very first auto-run, firing immediately
    // after a fresh deploy, measured 0.53x/0.40x; a clean manual re-run
    // moments later (container fully settled) measured 1.10x/0.96x on the
    // exact same hardware for the exact same profiles — the immediate
    // reading was contaminated by the container's own startup load (this
    // same boot sequence's other tasks, Next.js warming up, etc.), not a
    // real hardware number. A short wait lets that settle first.
    //
    // 3 min (2026-10-12) : aucune tâche pendant les 3 premières minutes, et
    // le benchmark passe par la file comme tâche lourde — jamais en même
    // temps qu'une autre tâche lourde.
    const { shouldAutoRunBenchmark } = await import("@/lib/playback/engine/serverBenchmark");
    if (shouldAutoRunBenchmark()) {
      setTimeout(() => {
        void import("@/lib/scheduler/engine")
          .then(({ queueTaskRun }) => {
            queueTaskRun("server-benchmark");
            console.log("[benchmark] auto-run après mise à jour mis en file");
          })
          .catch((e: unknown) => console.error(`[benchmark] auto-run après mise à jour échoué: ${(e as Error)?.message ?? e}`));
      }, 3 * 60_000).unref();
    }
  }
}
