import { getSeries, loadSeries, updateSeries } from "@/lib/library/store";
import { engineSeriesTitle } from "@/lib/library/seriesFolderTitle";
import { trackJobProgress } from "@/lib/jobs/cancelScope";
import { DEFAULT_QUALITY_PROFILES } from "@/lib/library/qualityProfiles";
import { encodeLibraryRef, type LibrarySeries } from "@/lib/library/types";
import { searchFromCache } from "@/lib/indexers/rssCache";
import { TV_CATEGORY_IDS } from "@/lib/indexers/categories";
import { parseRelease } from "@/lib/naming/parser";
import { releaseTitleMatches, seasonEpisodeMatches, seriesNeedsReleaseYear, seriesYearIsCompatible, releaseYearTarget, seriesSearchTitles } from "@/lib/library/matching";
import { isFankaiId } from "@/lib/metadata/fankaiWikitext";
import { withinSizeLimit, loadReleaseRules, normalizeCodec } from "@/lib/library/releaseRules";
import { isBlockedForSeriesAutoGrab } from "@/lib/library/decisionGuard";
import { searchTv } from "@/lib/indexers/torznab";
import { isRecentlyFailedRelease } from "@/lib/library/failedReleases";
import { buildGrabPayload } from "@/lib/indexers/grabPayload";
import { ENGINE_BASE, engineHeaders, ENGINE_TIMEOUT_MS } from "@/lib/engine/server";
import { emitNotification } from "@/lib/notifications/store";
import { loadIndexers } from "@/lib/indexers/store";
import { withoutRateLimited } from "@/lib/indexers/rateLimit";
import { recordSearchLog } from "@/lib/diagnostic/searchLog";
import { liveSearchRecentlyEmpty, noteLiveSearchEmpty } from "@/lib/library/liveSearchMemory";
import { languageSatisfies, MAX_LIVE_LANGUAGE_SEARCHES_PER_RUN, MAX_LIVE_CODEC_SEARCHES_PER_RUN, yieldToEventLoop, codecScore, parseReleases } from "@/lib/library/searchAndReplace";
import type { IndexerRelease } from "@/lib/indexers/types";
import { BLEACH_TMDB_ID, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";
import { bleachMatchingTitle, bleachReleaseTargets, bleachIndexerQueries } from "@/lib/library/bleachRelease";
import { prepareBleachGrab, markBleachGrabTargets } from "@/lib/library/bleachEngine";
import { withFanVersionTarget } from "@/lib/library/episodeTargetTitles";

/**
 * Episode-level counterpart to searchAndReplace.ts's language-upgrade path —
 * same `preferredLanguageUpgrade` setting, same languageSatisfies() rule, but
 * walking every monitored/available episode across every series instead of
 * every movie. Read-only — never grabs anything on its own, same as the
 * movie side. Custom-format upgrades aren't offered here: those compare a
 * whole release's score against the file's own basename score, which is a
 * much noisier signal per-episode than per-movie (episode releases carry far
 * less distinguishing text) — language is the one dimension that's both
 * clearly defined and exactly what episodes get tagged with (see
 * detectLanguage.ts / languageDetectionTask.ts).
 */

const RESOLUTION_ORDER = ["480p", "720p", "1080p", "2160p"];
const rank = (res: string | null) => (res ? RESOLUTION_ORDER.indexOf(res) : -1);

export interface EpisodeUpgradeCandidate {
  seriesId: string;
  seriesTitle: string;
  seasonNumber: number;
  episodeNumber: number;
  currentVersion: string;
  currentSize: number;
  detectedVersion: string;
  size: number;
  reasonKey: "languageUpgrade" | "audioCodecUpgrade" | "videoCodecUpgrade";
  reasonParams: Record<string, string>;
}
function versionLabel(resolution: string | null, videoCodec: string | null, audioCodec: string | null): string {
  return [resolution, videoCodec, audioCodec].filter(Boolean).join(" · ") || "?";
}

function computeSafeEpisodeMatches(
  parsedReleases: ReturnType<typeof parseReleases>,
  series: { tmdbId: number; title: string; originalTitle?: string | null; year: number | null; aliases?: string[] },
  seasonNumber: number,
  episodeNumber: number,
  currentResolution: string | null,
  rules: ReturnType<typeof loadReleaseRules>,
  profile: { allowedResolutions: string[] }
) {
  // Deux séries au même titre (ex. une série animée et sa version live action)
  // ont les mêmes S01E01 : sans l'année, un remplacement pourrait installer l'autre.
  const requireYear = seriesNeedsReleaseYear(series, loadSeries());
  return parsedReleases
    .map(item => series.tmdbId === BLEACH_TMDB_ID ? { ...item, parsed: parseRelease(bleachMatchingTitle(item.release.title, seasonNumber, false)) } : item)
    .filter(({ release }) => series.tmdbId !== BLEACH_TMDB_ID || bleachReleaseTargets([{ season: seasonNumber, episode: episodeNumber }], release.title).length > 0)
    .filter(({ parsed }) => releaseTitleMatches(parsed.title, series.title, series.aliases ?? []))
    .filter(({ parsed }) => seasonEpisodeMatches(parsed, seasonNumber, episodeNumber))
    // Seulement s'il existe un homonyme : sinon l'année d'une release de série (année de la
    // saison ou de la première diffusion selon les groupes) ne doit jamais écarter une release légitime.
    .filter(({ parsed }) => series.tmdbId === BLEACH_TMDB_ID || !requireYear || seriesYearIsCompatible(parsed.year, releaseYearTarget(series), true))
    .filter(({ release }) => !isBlockedForSeriesAutoGrab(release.title, rules, series.title).blocked)
    .filter(({ parsed }) => parsed.resolution && profile.allowedResolutions.includes(parsed.resolution))
    // Equal or better resolution only — a "replace" is never a downgrade in quality.
    .filter(({ parsed }) => rank(parsed.resolution) >= rank(currentResolution))
    .filter(({ release }) => withinSizeLimit(release.size, "episode"))
    .filter(({ release }) => !isRecentlyFailedRelease(release.infoHash));
}

function bestEpisodeLanguageMatch(matches: ReturnType<typeof computeSafeEpisodeMatches>, targetLanguage: string) {
  return matches
    .filter(({ parsed }) => parsed.language && languageSatisfies(targetLanguage, parsed.language))
    .sort((a, b) => rank(b.parsed.resolution) - rank(a.parsed.resolution) || b.release.score - a.release.score)[0];
}

/**
 * Same guard as isMeaningfulUpgrade() in searchAndReplace.ts (movie side) —
 * a language upgrade is legitimate independent of resolution/codec, but an
 * owned file with an unparsed language always "needs" one, so without this
 * bar an essentially identical release (same size within 10%) gets proposed
 * as a "replacement" for no real gain.
 */
function isMeaningfulEpisodeUpgrade(candidateSize: number, currentSize: number): boolean {
  if (!currentSize) return true;
  return Math.abs((candidateSize - currentSize) / currentSize) >= 0.10;
}

/** Every monitored, available episode across every series — flattened once, reused by both find and grab. */
function eligibleEpisodes(seriesList: LibrarySeries[]) {
  const out: { series: LibrarySeries; seasonNumber: number; episodeNumber: number; file: NonNullable<LibrarySeries["seasons"][number]["episodes"][number]["file"]> }[] = [];
  for (const series of seriesList) {
    for (const season of series.seasons) {
      for (const ep of season.episodes) {
        if (ep.status !== "available" || !ep.monitored || !ep.file) continue;
        out.push({ series, seasonNumber: season.seasonNumber, episodeNumber: ep.episodeNumber, file: ep.file });
      }
    }
  }
  return out;
}

/** See findUpgradeCandidates (searchAndReplace.ts) for why this flag exists
 *  — the eager dashboard row needs to stay cache-only/fast, the manually
 *  triggered panel keeps the full live-indexer fallback. */
export async function findEpisodeUpgradeCandidates(liveSearch = true): Promise<EpisodeUpgradeCandidate[]> {
  const rules = loadReleaseRules();
  const targetLanguage = rules.preferredLanguageUpgrade;
  if (!targetLanguage) return [];

  const candidates: EpisodeUpgradeCandidate[] = [];
  const cachedReleases = parseReleases(searchFromCache(TV_CATEGORY_IDS));
  let liveSearchesUsed = 0;
  let liveCodecSearchesUsed = 0;

  const eligible = [...eligibleEpisodes(loadSeries())];
  const tick = trackJobProgress(eligible.length);
  for (const { series, seasonNumber, episodeNumber, file } of eligible) {
    tick();
    if (needsBleachRepair(series)) continue;
    await yieldToEventLoop();
    const currentBasename = file.path.replace(/^.*[/\\]/, "");
    const currentLanguage = file.language ?? parseRelease(currentBasename).language;

    // Fast pre-check — skip computeSafeEpisodeMatches (heavy regex) if the
    // episode already matches every configured upgrade path.
    const wantsLanguageUpgrade = !!targetLanguage && !languageSatisfies(targetLanguage, currentLanguage);
    const wantsAudioUpgrade = !!rules.preferredAudioCodec && (file.audioCodec ?? "").toLowerCase() !== rules.preferredAudioCodec.toLowerCase();
    const wantsVideoUpgrade = !!rules.preferredVideoCodec && normalizeCodec(file.videoCodec) !== normalizeCodec(rules.preferredVideoCodec);
    // Codec-score upgrades (x264 → x265/AV1, same `codecScores` as the movie
    // side) need no preferredVideoCodec — the configured scores alone decide.
    const currentCodecScore = codecScore(file.videoCodec ?? parseRelease(currentBasename).videoCodec, rules);
    const bestPossibleCodecScore = Math.max(0, ...Object.values(rules.codecScores ?? {}));
    const wantsCodecScoreUpgrade = currentCodecScore < bestPossibleCodecScore;
    if (!wantsLanguageUpgrade && !wantsAudioUpgrade && !wantsVideoUpgrade && !wantsCodecScoreUpgrade) continue;

    const profile = DEFAULT_QUALITY_PROFILES.find((p) => p.id === series.qualityProfileId) ?? DEFAULT_QUALITY_PROFILES[0];

    const safeMatches = computeSafeEpisodeMatches(cachedReleases, series, seasonNumber, episodeNumber, file.resolution, rules, profile);

    let best: ReturnType<typeof computeSafeEpisodeMatches>[0] | undefined;
    let upgradeKind: EpisodeUpgradeCandidate["reasonKey"] | null = null;

    // Language upgrade (highest priority)
    if (wantsLanguageUpgrade) {
      const candidate = bestEpisodeLanguageMatch(safeMatches, targetLanguage);
      if (candidate && isMeaningfulEpisodeUpgrade(candidate.release.size, file.size)) {
        best = candidate;
        upgradeKind = "languageUpgrade";
      }
    }

    // Recherche directe déjà faite sans résultat pour ce fichier, mêmes règles : inutile de la refaire avant 3 jours.
    const liveKey = `${series.id}:${seasonNumber}:${episodeNumber}`;
    const languageSig = `${targetLanguage}|${currentLanguage}|${file.size}`;
    const codecSig = `${JSON.stringify(rules.codecScores ?? {})}|${file.videoCodec}|${file.size}`;

    // Live search fallback for language
    if (liveSearch && wantsLanguageUpgrade && !best && liveSearchesUsed < MAX_LIVE_LANGUAGE_SEARCHES_PER_RUN && !liveSearchRecentlyEmpty("episode-lang", liveKey, languageSig)) {
      const configuredIndexers = loadIndexers().filter((i) => i.enabled && i.protocol === "torrent");
      const indexers = withoutRateLimited(configuredIndexers);
      if (indexers.length > 0) {
        liveSearchesUsed++;
        const label = `${series.title} S${String(seasonNumber).padStart(2, "0")}E${String(episodeNumber).padStart(2, "0")}`;
        recordSearchLog("info", "search_and_replace_series.language_fallback_direct", `${label} — ${currentLanguage ?? "?"} détecté, cache sans ${targetLanguage}, recherche directe sur ${indexers.length} indexeur(s)`);
        const directReleases: IndexerRelease[] = [];
        for (const ix of indexers) {
          const queries = series.tmdbId === BLEACH_TMDB_ID ? bleachIndexerQueries(seasonNumber, episodeNumber) : [{ title: seriesSearchTitles(series)[0] ?? series.title, season: seasonNumber, episode: episodeNumber, tmdbId: isFankaiId(series.tmdbId) ? null : series.tmdbId, tvdbId: series.tvdbId ?? null, imdbId: series.imdbId ?? null }];
          const results: IndexerRelease[] = [];
          for (const query of queries) results.push(...await searchTv(ix, query, TV_CATEGORY_IDS).catch(() => [] as IndexerRelease[]));
          directReleases.push(...results);
        }
        const directMatches = computeSafeEpisodeMatches(parseReleases(directReleases), series, seasonNumber, episodeNumber, file.resolution, rules, profile);
        const candidate = bestEpisodeLanguageMatch(directMatches, targetLanguage);
        if (candidate && isMeaningfulEpisodeUpgrade(candidate.release.size, file.size)) {
          best = candidate;
          upgradeKind = "languageUpgrade";
        } else {
          noteLiveSearchEmpty("episode-lang", liveKey, languageSig);
        }
      }
    }

    // Audio codec upgrade
    if (!best && rules.preferredAudioCodec) {
      const currentAudio = (file.audioCodec ?? "").toLowerCase();
      if (currentAudio !== rules.preferredAudioCodec.toLowerCase()) {
        best = safeMatches.find(({ parsed }) => (parsed.audioCodec ?? "").toLowerCase() === rules.preferredAudioCodec!.toLowerCase());
        if (best) upgradeKind = "audioCodecUpgrade";
      }
    }

    // Video codec upgrade
    if (!best && rules.preferredVideoCodec) {
      if (normalizeCodec(file.videoCodec) !== normalizeCodec(rules.preferredVideoCodec)) {
        best = safeMatches.find(({ parsed }) => normalizeCodec(parsed.videoCodec) === normalizeCodec(rules.preferredVideoCodec!));
        if (best) upgradeKind = "videoCodecUpgrade";
      }
    }

    // Codec-score upgrade — same `codecScores` from Settings → Qualité as the
    // movie side (x264 → x265/AV1), no preferredVideoCodec needed.
    if (!best && wantsCodecScoreUpgrade) {
      const candidate = safeMatches
        .filter(({ parsed }) => codecScore(parsed.videoCodec, rules) > currentCodecScore)
        .sort((a, b) => codecScore(b.parsed.videoCodec, rules) - codecScore(a.parsed.videoCodec, rules) || b.release.score - a.release.score)[0];
      if (candidate && isMeaningfulEpisodeUpgrade(candidate.release.size, file.size)) {
        best = candidate;
        upgradeKind = "videoCodecUpgrade";
      }
    }

    // Live fallback for codec score — the RSS cache holds only the ~50-150
    // most recent site-wide releases, so episodes of older catalog series
    // almost never appear in it; the direct search below mirrors the grab
    // side so the panel doesn't stay empty while "Remplacer" would find one.
    // Bounded the same way as the language fallback above.
    if (liveSearch && !best && wantsCodecScoreUpgrade && liveCodecSearchesUsed < MAX_LIVE_CODEC_SEARCHES_PER_RUN && !liveSearchRecentlyEmpty("episode-codec", liveKey, codecSig)) {
      const configuredIndexers = loadIndexers().filter((i) => i.enabled && i.protocol === "torrent");
      const indexers = withoutRateLimited(configuredIndexers);
      if (indexers.length > 0) {
        liveCodecSearchesUsed++;
        const label = `${series.title} S${String(seasonNumber).padStart(2, "0")}E${String(episodeNumber).padStart(2, "0")}`;
        recordSearchLog("info", "search_and_replace_series.codec_fallback_direct", `${label} — cache sans meilleur codec, recherche directe sur ${indexers.length} indexeur(s)`);
        const directReleases: IndexerRelease[] = [];
        for (const ix of indexers) {
          const queries = series.tmdbId === BLEACH_TMDB_ID ? bleachIndexerQueries(seasonNumber, episodeNumber) : [{ title: seriesSearchTitles(series)[0] ?? series.title, season: seasonNumber, episode: episodeNumber, tmdbId: isFankaiId(series.tmdbId) ? null : series.tmdbId, tvdbId: series.tvdbId ?? null, imdbId: series.imdbId ?? null }];
          const results: IndexerRelease[] = [];
          for (const query of queries) results.push(...await searchTv(ix, query, TV_CATEGORY_IDS).catch(() => [] as IndexerRelease[]));
          directReleases.push(...results);
        }
        const directMatches = computeSafeEpisodeMatches(parseReleases(directReleases), series, seasonNumber, episodeNumber, file.resolution, rules, profile);
        const candidate = directMatches
          .filter(({ parsed }) => codecScore(parsed.videoCodec, rules) > currentCodecScore)
          .sort((a, b) => codecScore(b.parsed.videoCodec, rules) - codecScore(a.parsed.videoCodec, rules) || b.release.score - a.release.score)[0];
        if (candidate && isMeaningfulEpisodeUpgrade(candidate.release.size, file.size)) {
          best = candidate;
          upgradeKind = "videoCodecUpgrade";
        } else {
          noteLiveSearchEmpty("episode-codec", liveKey, codecSig);
        }
      }
    }

    if (!best || !upgradeKind) continue;

    const reasonParams: Record<string, string> = upgradeKind === "languageUpgrade"
      ? { from: currentLanguage ?? "?", to: targetLanguage! }
      : upgradeKind === "audioCodecUpgrade"
        ? { from: file.audioCodec ?? "?", to: rules.preferredAudioCodec! }
        : { from: file.videoCodec ?? "?", to: best.parsed.videoCodec ?? "?" }; 

    candidates.push({
      seriesId: series.id,
      seriesTitle: series.title,
      seasonNumber,
      episodeNumber,
      currentVersion: versionLabel(file.resolution, file.videoCodec, file.audioCodec),
      currentSize: file.size,
      detectedVersion: versionLabel(best.parsed.resolution, best.parsed.videoCodec, best.parsed.audioCodec),
      size: best.release.size,
      reasonKey: upgradeKind,
      reasonParams,
    });
  }

  return candidates;
}

export type GrabEpisodeUpgradeResult = { ok: true } | { ok: false; error: "not_found" | "no_candidate" | "engine_unreachable" };

/** Re-evaluates and grabs the current best language-upgrade candidate for one episode — never auto-triggered, always an explicit user click. */
export async function grabEpisodeUpgradeCandidate(seriesId: string, seasonNumber: number, episodeNumber: number): Promise<GrabEpisodeUpgradeResult> {
  const series = getSeries(seriesId);
  const season = series?.seasons.find((s) => s.seasonNumber === seasonNumber);
  const episode = season?.episodes.find((e) => e.episodeNumber === episodeNumber);
  if (!series || !episode?.file) return { ok: false, error: "not_found" };
  if (needsBleachRepair(series)) return { ok: false, error: "no_candidate" };

  const rules = loadReleaseRules();
  const targetLanguage = rules.preferredLanguageUpgrade;
  if (!targetLanguage) return { ok: false, error: "no_candidate" };
  const profile = DEFAULT_QUALITY_PROFILES.find((p) => p.id === series.qualityProfileId) ?? DEFAULT_QUALITY_PROFILES[0];

  let matches = computeSafeEpisodeMatches(parseReleases(searchFromCache(TV_CATEGORY_IDS)), series, seasonNumber, episodeNumber, episode.file.resolution, rules, profile);
  let best = bestEpisodeLanguageMatch(matches, targetLanguage);

  if (!best) {
    const configuredIndexers = loadIndexers().filter((i) => i.enabled && i.protocol === "torrent");
    const indexers = withoutRateLimited(configuredIndexers);
    if (indexers.length > 0) {
      const directReleases: IndexerRelease[] = [];
      for (const ix of indexers) {
        const queries = series.tmdbId === BLEACH_TMDB_ID ? bleachIndexerQueries(seasonNumber, episodeNumber) : [{ title: seriesSearchTitles(series)[0] ?? series.title, season: seasonNumber, episode: episodeNumber, tmdbId: isFankaiId(series.tmdbId) ? null : series.tmdbId, tvdbId: series.tvdbId ?? null, imdbId: series.imdbId ?? null }];
        const results: IndexerRelease[] = [];
        for (const query of queries) results.push(...await searchTv(ix, query, TV_CATEGORY_IDS).catch(() => [] as IndexerRelease[]));
        directReleases.push(...results);
      }
      matches = computeSafeEpisodeMatches(parseReleases(directReleases), series, seasonNumber, episodeNumber, episode.file.resolution, rules, profile);
      best = bestEpisodeLanguageMatch(matches, targetLanguage);
    }
  }

  if (!best) return { ok: false, error: "no_candidate" };

  const payload = await buildGrabPayload({ magnetUrl: best.release.magnetUrl, downloadUrl: best.release.downloadUrl, indexerId: best.release.indexerId });
  if ("error" in payload) return { ok: false, error: "engine_unreachable" };

  try {
    const libraryRef = encodeLibraryRef({ kind: "episode", seriesId, season: seasonNumber, episode: episodeNumber });
    const planned = await prepareBleachGrab(libraryRef, best.release.title, { season: seasonNumber, episode: episodeNumber });
    const res = await fetch(`${ENGINE_BASE}/torrents`, {
      method: "POST",
      headers: engineHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({
        ...payload,
        category: "series",
        libraryRef,
        title: await engineSeriesTitle(libraryRef, series.title),
        episodeTarget: planned.targets ? planned.single : withFanVersionTarget(libraryRef, planned.single),
      }),
      signal: AbortSignal.timeout(ENGINE_TIMEOUT_MS),
    });
    const torrent = await res.json();
    if (!res.ok) return { ok: false, error: "engine_unreachable" };
    if (planned.targets) markBleachGrabTargets(seriesId, torrent.infoHash, planned.targets);

    const newSeasons = (getSeries(seriesId) ?? series).seasons.map((s) =>
      s.seasonNumber !== seasonNumber
        ? s
        : { ...s, episodes: s.episodes.map((e) => (e.episodeNumber === episodeNumber ? { ...e, status: "downloading" as const, activeInfoHash: torrent.infoHash } : e)) }
    );
    updateSeries(series.id, { seasons: newSeasons });

    emitNotification(
      "grab_episode",
      `${series.title} — ${seasonNumber}x${String(episodeNumber).padStart(2, "0")} — remplacement lancé (langue)`,
      `/title/series/${series.tmdbId}`,
      { title: series.title, code: `${seasonNumber}x${String(episodeNumber).padStart(2, "0")}` }
    );
    return { ok: true };
  } catch {
    return { ok: false, error: "engine_unreachable" };
  }
}
