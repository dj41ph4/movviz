import type { ReleaseInfo } from "@/lib/naming/types";
import { hasFanMarker, isFankaiId } from "@/lib/metadata/fankaiWikitext";

/**
 * Release-to-library matching — the piece most naive downloaders skip:
 * a text search against an indexer returns whatever it thinks is
 * relevant, not necessarily the exact title asked for. Grabbing the top-scored
 * result without checking it's actually the right movie/show is how you end up
 * downloading the wrong thing. This module gates candidates by parsed title
 * (fuzzy, accent/punctuation-insensitive), release year (movies), and season/
 * episode number (series) before scoring ever comes into play.
 */

// Combining diacritical marks (U+0300-U+036F), built from code points to
// avoid embedding literal combining characters in source.
const DIACRITICS_RE = new RegExp(
  `[${String.fromCharCode(0x0300)}-${String.fromCharCode(0x036f)}]`,
  "g"
);

// Non-Latin scripts a title can legitimately be written in — CJK, Hangul,
// Cyrillic, Arabic, Hebrew, Thai, Devanagari. Scene/tracker releases are
// virtually always named in Latin script regardless of the work's actual
// origin (confirmed live: "BAKI-DOU : Le samouraï invincible", TMDb original
// title "刃牙道", has zero releases matching against the Japanese title
// across 75 raw indexer results — every release is named "BAKI DOU..." in
// Latin script). A single character in one of these ranges is enough to
// disqualify the whole string as a search target.
const NON_LATIN_SCRIPT_RE = /[぀-ヿ㐀-鿿가-힯Ѐ-ӿ؀-ۿ֐-׿฀-๿ऀ-ॿ]/;

/**
 * Picks the best title to search torrent indexers with. The original title
 * usually wins over the localized one (a French title like "Ma vie avec les
 * Walter Boys" never matches a release named "My.Life.With.The.Walter.Boys"
 * — scene releases are named after the original). But when the original
 * title is itself written in a non-Latin script, it's useless as a search
 * target — no scene release is ever named in Japanese/Chinese/Korean/
 * Cyrillic/etc — so the localized title (whatever script it's actually
 * released under in the West) is the only usable fallback, imperfect as it
 * may be.
 */
export function pickSearchTitle(title: string, originalTitle: string | null | undefined): string {
  if (!originalTitle || originalTitle === title) return title;
  if (NON_LATIN_SCRIPT_RE.test(originalTitle)) return title;
  return originalTitle;
}

/** Search the original title first, then the localized title and at most one
 * explicit alias only if earlier queries found no eligible release. Keep all
 * aliases for local matching; limiting remote variants protects indexer quotas. */
export function searchTitleVariants(title: string, originalTitle: string | null | undefined, aliases: string[] = []): string[] {
  const variants = [pickSearchTitle(title, originalTitle), title, ...aliases];
  const seen = new Set<string>();
  return variants.filter((variant, index) => {
    const key = normalizeTitle(variant);
    if (index === 0) { seen.add(key || variant); return true; }
    if (!key || seen.has(key) || NON_LATIN_SCRIPT_RE.test(variant)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);
}

/** A Fan-Kai fiche title without its kaieur: « Naruto Yabai (Triggerforce) » → « Naruto Yabai ». */
export function fanReleaseName(title: string): string {
  return title.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

/**
 * Titles sent to the indexers for a series. A Fan-Kai version's fiche names
 * its kaieur (« Naruto Yabai (Triggerforce) ») but its releases never do
 * (« Naruto.Yabai.2002.INTEGRALE.MULTi…-FanKai »), and an indexer's text
 * search needs every word: confirmed live on C411 and Tr4ker, 0 results with
 * the kaieur, 6 without.
 */
export function seriesSearchTitles(series: { tmdbId: number; title: string; originalTitle?: string | null; aliases?: string[] }): string[] {
  if (!isFankaiId(series.tmdbId)) return searchTitleVariants(series.title, series.originalTitle, series.aliases);
  return [...new Set([series.title, ...(series.aliases ?? [])].map(fanReleaseName).filter(Boolean))].slice(0, 3);
}

/**
 * The year a release of this series is checked against. A Fan-Kai version's
 * releases carry the original anime's year (« Naruto.Yabai.2002… », the
 * version itself dates from 2023), never the cut's: no year check — the fan
 * marker in the title already tells the version from its series.
 */
export function releaseYearTarget(series: { tmdbId: number; year: number | null }): number | null {
  return isFankaiId(series.tmdbId) ? null : series.year;
}

// The background searches (missing movies, release day, RSS) compare the
// same release names against the same library titles on every pass: these
// pure functions were a measured ~5 s of CPU per pass (profile 2026-09-26).
// Their results are remembered — same input, same output, bounded memory.
const MEMO_MAX = 20_000;
function remember<V>(memo: Map<string, V>, key: string, compute: () => V): V {
  const known = memo.get(key);
  if (known !== undefined) return known;
  const value = compute();
  if (memo.size >= MEMO_MAX) memo.clear();
  memo.set(key, value);
  return value;
}
const gMemo = globalThis as typeof globalThis & { __movvizTitleMemo?: { normalized: Map<string, string>; similarity: Map<string, number> } };
const titleMemo = (gMemo.__movvizTitleMemo ??= { normalized: new Map(), similarity: new Map() });

export function normalizeTitle(s: string): string {
  return remember(titleMemo.normalized, s, () => normalizeTitleUncached(s));
}

function normalizeTitleUncached(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(DIACRITICS_RE, "")
    .replace(/&/g, "and")
    .replace(/\+/g, " plus ")
    .replace(/[‘’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^(the|a|an)\s+/, "")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Uint16Array(n + 1);
  let curr = new Uint16Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/**
 * Whole-word containment: "the office" contains "office", but "chi" must
 * NOT be considered contained in "machina" just because the letters appear
 * in sequence mid-word. Word-boundary anchored so short titles (a real
 * hazard after normalizeTitle strips "the"/"a"/"an" down to a 3-4 letter
 * word) can't silently swallow unrelated longer ones.
 */
function containsAsWords(haystack: string, needle: string): boolean {
  // Both sides come out of normalizeTitle — [a-z0-9] words, single spaces,
  // trimmed — so the word-boundary regex (compiled on every call) is exactly
  // a search for the needle between spaces.
  return ` ${haystack} `.includes(` ${needle} `);
}

/**
 * Whole-string character-edit-distance is blind to a wholesale word
 * substitution when the differing word happens to be similar in spelling
 * and length — confirmed live: "How I Met Your Father" (a real, unrelated
 * spin-off show) scored ~91% similar to a search for "How I Met Your
 * Mother" by raw Levenshtein distance alone, comfortably above the match
 * threshold, because "father"/"mother" differ by only 2 of 6 characters
 * relative to the full ~22-character title. When both titles have the same
 * word count, a single word that isn't at least a plausible spelling
 * variant of its counterpart (typo/accent difference, not a different word
 * entirely) is disqualifying on its own, regardless of how close the
 * character-level ratio makes the two strings look overall.
 */
function hasWholesaleWordSubstitution(na: string, nb: string): boolean {
  const wa = na.split(" ").filter(Boolean);
  const wb = nb.split(" ").filter(Boolean);
  if (wa.length !== wb.length) return hasUnmatchedWordOfShorterTitle(wa, wb);
  if (wa.length < 2) return false;
  for (let i = 0; i < wa.length; i++) {
    if (wa[i] === wb[i]) continue;
    const wDist = levenshtein(wa[i], wb[i]);
    const wMaxLen = Math.max(wa[i].length, wb[i].length);
    // A word-level edit distance under 25% of the word's own length is a
    // plausible spelling variant (e.g. "colour"/"color"); anything more is
    // a genuinely different word standing in the same position, not a
    // variant of the same one.
    if (wMaxLen === 0 || wDist / wMaxLen > 0.25) return true;
  }
  return false;
}

/**
 * Different word counts: "Mr Bean The Animated Series" against "Batman: The Animated
 * Series" is 78% similar by characters because three of the words are shared, yet it is
 * another show (confirmed live: it was downloaded as Batman's season 1). When the SHORTER
 * title holds a word with no equivalent (exact or plausible spelling variant) among the
 * longer one's remaining words, a word was substituted rather than merely added.
 */
function hasUnmatchedWordOfShorterTitle(wa: string[], wb: string[]): boolean {
  const [shorter, longer] = wa.length < wb.length ? [wa, wb] : [wb, wa];
  if (shorter.length < 2) return false;
  const pool = [...longer];
  const rest: string[] = [];
  for (const word of shorter) {
    const at = pool.indexOf(word);
    if (at >= 0) pool.splice(at, 1);
    else rest.push(word);
  }
  for (const word of rest) {
    const at = pool.findIndex((other) => levenshtein(word, other) / Math.max(word.length, other.length) <= 0.25);
    if (at < 0) return true;
    pool.splice(at, 1);
  }
  return false;
}

/** Country/region words that turn a title into a distinct national edition of
 *  the same format. Deliberately excludes "us"/"uk" — releases routinely tag
 *  the original show that way ("The Office US"). Mirrored in
 *  workers/releaseMatchWorker.mjs — keep in sync. */
const EDITION_MARKERS = new Set([
  "quebec", "canada", "france", "belgique", "belgium", "suisse", "switzerland",
  "germany", "deutschland", "italia", "espana", "australia", "brasil", "india",
  "japan", "korea", "mexico", "latam",
]);

/** True when `longer` has an edition marker among the words `shorter` lacks. */
function hasEditionMarker(longer: string, shorter: string): boolean {
  const have = new Set(shorter.split(" "));
  return longer.split(" ").some((w) => EDITION_MARKERS.has(w) && !have.has(w));
}

/** 0..1 similarity — 1 is identical, accent/case/punctuation-insensitive.
 *  Optional `yearInfo` gates the containment bonus on the release year:
 *  without it (other callers) the bonus applies whenever the title is fully
 *  contained — they enforce the year themselves right after this call. */
export function titleSimilarity(
  a: string,
  b: string,
  yearInfo?: { year: string | null; targetYear: number | null }
): number {
  const key = `${a}\u0000${b}\u0000${yearInfo ? `${yearInfo.year ?? ""}\u0000${yearInfo.targetYear ?? ""}` : "-"}`;
  return remember(titleMemo.similarity, key, () => titleSimilarityUncached(a, b, yearInfo));
}

function titleSimilarityUncached(
  a: string,
  b: string,
  yearInfo?: { year: string | null; targetYear: number | null }
): number {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  // Containment is only trustworthy once the shorter title is long enough
  // that a coincidental substring match is implausible.
  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 4 && containsAsWords(longer, shorter)) {
    // A short release title fully contained in the official one is usually
    // a real match (e.g. "Agents of Shield" inside "Marvel's Agents of
    // S.H.I.E.L.D."). But when the longer side just keeps going with extra
    // words, it's often a DIFFERENT, related title entirely — e.g. "Once
    // Upon a Time" is fully contained in "Once Upon a Time in Wonderland",
    // a distinct spin-off series, not a variant release title of the same
    // show. Scale the score down as that extra tail grows.
    const extraWords = longer.split(" ").filter(Boolean).length - shorter.split(" ").filter(Boolean).length;
    // A national edition of a format ("Hot Ones Quebec" vs "Hot Ones") is a
    // different show with its own seasons — never a variant name of the base.
    if (hasEditionMarker(longer, shorter)) return Math.min(0.5, 0.9 - extraWords * 0.15);
    // Single-word short titles matched by containment are extremely likely
    // false positives ("Lucky" inside "Lucky Luke"), since nearly every
    // multi-word series shares its first word with something else. Penalise
    // them so only longer, more distinctive short titles pass.
    const shortWords = shorter.split(" ").filter(Boolean).length;
    const singleWordPenalty = shortWords <= 1 && extraWords > 0 ? 0.15 : 0;
    const base = Math.max(0.5, 0.9 - extraWords * 0.15 - singleWordPenalty);
    // Containment bonus: scene releases routinely DROP subtitle words, so
    // the official title is longer than the release name ("Tafiti" ⊂
    // "Tafiti - Ab durch die Wüste" — French release "Tafiti 2026 MULTi VFF
    // 1080p" parsed to the single word "Tafiti"). The extra-words penalty
    // floors those at 0.5, under the 0.72 threshold, silently rejecting the
    // only real releases of the movie. When the year agrees (or the release
    // states none), the year gate can't disambiguate, so full containment
    // wins. When the release DOES state a year that conflicts (a genuine
    // different film), the year gate below (or the caller's own
    // yearIsCompatible right after this call) still rejects it.
    // Le bonus ne vaut QUE si c'est la release qui raccourcit le titre
    // officiel (mots de sous-titre retirés). Quand c'est la release qui
    // AJOUTE des mots au titre attendu, c'est un autre film : « L Odyssee de
    // Celeste 2026 » contient « L Odyssee » avec la même année, et l'ancien
    // bonus (0.85) l'avait fait télécharger pour « L'Odyssée » (2026). En
    // recherche de release (yearInfo fourni), ces mots en trop la rejettent ;
    // le cas légitime « titre + titre original » collés reste couvert par
    // matchesConcatenatedAlias.
    const releaseAddsWords = !!yearInfo && longer === na && extraWords > 0;
    if (releaseAddsWords) return Math.min(base, 0.6);
    const yearOk = yearIsCompatible(yearInfo?.year ?? null, yearInfo?.targetYear ?? null);
    return yearOk ? Math.max(base, 0.85) : base;
  }
  const dist = levenshtein(na, nb);
  const charSim = Math.max(0, 1 - dist / Math.max(na.length, nb.length));
  if (hasWholesaleWordSubstitution(na, nb)) return Math.min(charSim, 0.5);
  return charSim;
}

const TITLE_MATCH_THRESHOLD = 0.72;

/** Extracts a trailing sequel/part number (1-2 digits) from an already
 *  normalized title, e.g. "rush hour 3" -> { base: "rush hour", num: 3 }.
 *  Capped at 2 digits on purpose — a 4-digit trailing number is almost
 *  always a year baked into the title itself (Blade Runner 2049), not a
 *  sequel count, and treating it as one would misfire on those. */
function extractTrailingSequelNumber(normalized: string): { base: string; num: number } | null {
  const m = normalized.match(/^(.*\S)\s(\d{1,2})$/);
  if (!m) return null;
  return { base: m[1], num: parseInt(m[2], 10) };
}

/**
 * Franchise awareness: a release parsed as "Rush Hour 3" must never be
 * accepted for a search targeting "Rush Hour 4" just because the strings are
 * ~91% similar by Levenshtein distance — same protection applies to any
 * numbered sequel (Avatar 2 vs 3, John Wick 4 vs 3, Toy Story 5 vs 4, …) with
 * no franchise names hardcoded. Only fires when the two titles are identical
 * except for that trailing number, so it can never misfire on an unrelated
 * title that merely ends in a digit with nothing to compare it against
 * (e.g. "District 9", "Blade Runner 2049" against a completely different
 * target) — those have no matching "base" on the other side.
 */
export function sequelNumbersConflict(parsedTitle: string, targetTitle: string): boolean {
  const a = extractTrailingSequelNumber(normalizeTitle(parsedTitle));
  const b = extractTrailingSequelNumber(normalizeTitle(targetTitle));
  if (!a || !b) return false;
  return a.base === b.base && a.num !== b.num;
}

/** True when `parsedTitle`, once normalized, is EXACTLY the official title
 *  concatenated with one of the configured aliases (either order, single
 *  space between) — the "localized title + romanized original title glued
 *  together" pattern many anime release/fansub groups use (e.g. "Moi Quand
 *  Je Me Reincarne En Slime Tensei Shitara Slime Datta Ken"), which the
 *  extra-words penalty in titleSimilarity() above scores below threshold.
 *  Deliberately exact-match only, never fuzzy: this is an opt-in,
 *  admin-confirmed exception to that penalty, not a loosening of it — an
 *  alias must be added by a human confirming it's genuinely another name for
 *  this exact title before it has any effect. With no aliases configured
 *  (the default) this function is a no-op. */
function matchesConcatenatedAlias(parsedTitle: string, targetTitle: string, aliases: string[]): boolean {
  const np = normalizeTitle(parsedTitle);
  if (!np) return false;
  // Deux formes par nom : avec et sans article initial. normalizeTitle retire
  // « the/a/an » en tête, mais au milieu d'un titre collé (« L Odyssee The
  // Odyssey ») l'article reste — sans la forme complète, la concaténation
  // exacte « titre + titre original » n'était jamais reconnue.
  const forms = (name: string) => [...new Set([normalizeTitle(name), normalizeTitle(`zz ${name}`).replace(/^zz /, "")].filter(Boolean))];
  const targets = forms(targetTitle);
  if (targets.length === 0) return false;
  for (const alias of aliases) {
    for (const na of forms(alias)) {
      for (const nt of targets) {
        if (np === `${nt} ${na}`.trim() || np === `${na} ${nt}`.trim()) return true;
      }
    }
  }
  return false;
}

const titleIndexHolder = globalThis as typeof globalThis & { __movvizLibraryTitleIndex?: () => ReadonlySet<string> };

/** The library store registers the normalized titles of every movie and series it holds. */
export function registerLibraryTitleIndex(index: () => ReadonlySet<string>) {
  titleIndexHolder.__movvizLibraryTitleIndex = index;
}

/**
 * A release named EXACTLY like another title of the library belongs to that title. Containment
 * otherwise accepts it for a longer one ("Dragon Ball Super" for "Dragon Ball Super : Beerus",
 * a different series with its own TMDb entry), because scene releases do drop subtitles.
 * The target's own names (title, aliases) always win, so an alias deliberately set by a person
 * keeps working.
 */
export function belongsToAnotherLibraryTitle(parsedTitle: string, targetTitle: string, aliases: string[] = []): boolean {
  const np = normalizeTitle(parsedTitle);
  if (!np) return false;
  const own = [targetTitle, ...aliases].map(normalizeTitle);
  if (own.some((t) => t === np)) return false;
  if (franchiseSiblingConflict(np, own)) return true;
  return titleIndexHolder.__movvizLibraryTitleIndex?.().has(np) ?? false;
}

const startsWithName = (title: string, name: string) => title === name || title.startsWith(`${name} `);

/**
 * The release starts with the name of another series of the franchise, longer
 * than any name of the target: « Dragon Ball Z Remastered » is Dragon Ball Z
 * for « Dragon Ball », « Dragon Ball Z Kai The Final Chapters » is Kai for
 * « Dragon Ball Z ». Extra words after the target's own name stay accepted
 * (« Dragon Ball Z Remastered » for Dragon Ball Z).
 */
function franchiseSiblingConflict(release: string, own: string[]): boolean {
  let sibling: ReadonlySet<string> | null = null;
  let siblingLength = 0;
  for (const names of FRANCHISE_SERIES) {
    for (const name of names) {
      if (name.length > siblingLength && startsWithName(release, name)) { sibling = names; siblingLength = name.length; }
    }
  }
  if (!sibling) return false;
  if (own.some((t) => sibling.has(t))) return false;
  const ownLength = Math.max(0, ...own.filter((t) => startsWithName(release, t)).map((t) => t.length));
  return siblingLength > ownLength;
}

/**
 * Distinct series of one franchise, each with the names its releases carry. A
 * release named exactly like one of them belongs to it even when that series
 * is not in the library: « Dragon Ball Super S02 » went to Dragon Ball S2 on
 * 2026-09-08 (13 copies found on 2026-11-30), before the library-index check
 * existed, and it would still go there for a library without Dragon Ball Super.
 */
const FRANCHISE_SERIES: ReadonlyArray<ReadonlySet<string>> = [
  ["Dragon Ball"],
  ["Dragon Ball Z"],
  ["Dragon Ball GT"],
  ["Dragon Ball Super"],
  ["Dragon Ball Z Kai", "Dragon Ball Kai"],
  ["Dragon Ball Daima"],
  ["Super Dragon Ball Heroes", "Dragon Ball Heroes"],
  ["Dragon Ball Super Beerus"],
].map((names) => new Set(names.map(normalizeTitleUncached)));

/**
 * A fan version (« Death Note Kaï », « Bleach Yabai ») and the series it is
 * cut from are two titles: the shared words would otherwise let a release of
 * one be grabbed or imported for the other, since containment is accepted
 * (scene releases drop subtitles). A release names a fan version when its
 * title ends with the marker; the target does when all its names do.
 */
export function fanVersionConflict(parsedTitle: string, candidates: string[]): boolean {
  const names = candidates.filter((c) => c.trim());
  if (names.length === 0) return false;
  return hasFanMarker(parsedTitle) ? !names.some(hasFanMarker) : names.every(hasFanMarker);
}

/** Does this parsed release's title plausibly refer to the target movie/series? */
export function releaseTitleMatches(
  parsedTitle: string,
  targetTitle: string,
  aliases: string[] = [],
  yearInfo?: { year: string | null; targetYear: number | null }
): boolean {
  const candidates = [targetTitle, ...aliases];
  if (fanVersionConflict(parsedTitle, candidates)) return false;
  if (belongsToAnotherLibraryTitle(parsedTitle, targetTitle, aliases)) return false;
  // A sequel-number conflict is disqualifying on its own — a close name
  // never overrides it, checked before everything below.
  if (candidates.some((t) => sequelNumbersConflict(parsedTitle, t))) return false;
  // Opt-in exact "official title + alias" concatenation, checked before the
  // fuzzy pass since that's exactly the shape the extra-words penalty rejects.
  if (matchesConcatenatedAlias(parsedTitle, targetTitle, aliases)) return true;
  return candidates.some((t) => titleSimilarity(parsedTitle, t, yearInfo) >= TITLE_MATCH_THRESHOLD);
}

interface LibraryTitleLike {
  title: string;
  year: number | null;
  originalTitle?: string | null;
  aliases?: string[];
}

/**
 * Duplicate-library-entry guard: two records describe the same title when
 * ANY of their name variants (official title, original title, aliases)
 * agree, AND the years are compatible. TMDb hosts duplicate entries (same
 * show, different tmdbId — Yellowstone 19355/73586, My Life with the Walter
 * Boys, Lucky, Berserk, One Piece, Ben 10, Scrubs, Avatar, Hot Ones…), which
 * a tmdbId-only lookup lets slip in as a second library entry. Never merges
 * reboots: different years never match.
 */
export function libraryEntriesMatch(a: LibraryTitleLike, b: LibraryTitleLike): boolean {
  if (!yearIsCompatible(a.year != null ? String(a.year) : null, b.year)) return false;
  const aNames = [a.title, a.originalTitle ?? "", ...(a.aliases ?? [])].filter(Boolean);
  const bNames = [b.title, b.originalTitle ?? "", ...(b.aliases ?? [])].filter(Boolean);
  for (const an of aNames) {
    for (const bn of bNames) {
      if (an === bn) return true;
      if (titleSimilarity(an, bn) >= TITLE_MATCH_THRESHOLD) return true;
    }
  }
  return false;
}

/** Movies: if the release states a year, it must be within 2 of the target — absent year is not disqualifying.
 *  Tolerance is 2 (not 1) to cover physical releases (BD/DVD) that lag up to two years behind the theatrical date,
 *  e.g. a German film released in 2024 whose French Blu-ray says 2026 in the release name. */
export function yearIsCompatible(parsedYear: string | null, targetYear: number | null): boolean {
  if (!parsedYear || !targetYear) return true;
  return Math.abs(parseInt(parsedYear, 10) - targetYear) <= 2;
}

type SeriesIdentity = { tmdbId: number; title: string; originalTitle?: string | null; year: number | null };

/** A season number cannot distinguish two same-named shows in the library. */
export function seriesNeedsReleaseYear(target: SeriesIdentity, library: SeriesIdentity[]): boolean {
  if (!target.year || isFankaiId(target.tmdbId)) return false;
  // normalizeTitle is Latin-only: Japanese/Chinese/etc names become "".
  // An empty key must never make every non-Latin original title a homonym.
  const names = new Set([target.title, target.originalTitle].filter((name): name is string => !!name).map(normalizeTitle).filter(Boolean));
  return library.some((other) => other.tmdbId !== target.tmdbId && other.year != null && other.year !== target.year &&
    [other.title, other.originalTitle].some((name) => !!name && names.has(normalizeTitle(name))));
}

/** With a known homonym, an absent year is ambiguous; movie year tolerance is unsafe too. */
export function seriesYearIsCompatible(parsedYear: string | null, targetYear: number | null, requireYear: boolean): boolean {
  return requireYear ? parsedYear != null && Number(parsedYear) === targetYear : yearIsCompatible(parsedYear, targetYear);
}

// Explicit season/episode markers only (S01, S01E05, "Saison 2", "Season 3").
// Deliberately NOT parseRelease().season: that one also flags "Special"/"OVA"
// as season 0, which would wrongly reject a "Special Edition" movie release.
// Mirrored in workers/releaseMatchWorker.mjs — keep in sync.
const SERIES_MARKER_RE = /\bS\d{1,2}E\d{1,3}|\bS\d{1,2}\b|\b(?:Saisons?|Seasons?|Seizoen|Staffel|Temporadas?)[.\s]?\d{1,2}\b/i;

/** True when a release name is plainly a TV season/episode, so it can never be a movie. */
export function looksLikeSeriesRelease(releaseTitle: string): boolean {
  return SERIES_MARKER_RE.test(releaseTitle);
}

/**
 * Series: the parsed season must match exactly. For a specific-episode search
 * the parsed episode must match too; for a season-pack search the release
 * must not itself be a single unrelated episode.
 *
 * Single-season part fallback (series split in the DVD order — e.g.
 * Disjointed: 1 season of 20 episodes, released as "S01.PART.01" +
 * "S02.S01.PART.02" or plainly "S01"/"S02"): a release parsed as part P ≥ 2
 * covers the tail of the season, episodes
 * ((P-1)*partSize+1 .. min(total, P*partSize)) with partSize = ceil(total/P).
 * Only active when the caller passes `singleSeasonTotalEpisodes` (i.e. the
 * series has exactly ONE season) — for any multi-season series the exact
 * season match below stays the only rule, so a real season 2 is never
 * reinterpreted as a part.
 */
export function partPackEpisodeRange(totalEpisodes: number, partNumber: number): { start: number; end: number } {
  const partSize = Math.ceil(totalEpisodes / partNumber);
  return { start: (partNumber - 1) * partSize + 1, end: Math.min(totalEpisodes, partNumber * partSize) };
}

/** Deliberately minimal structural series shape — callers pass a
 *  LibrarySeries without this module importing the store. */
export interface PartPackSeriesLike {
  seasons: Array<{ episodes: Array<unknown> }>;
}

/** Resolves a parsed release to its season-part mapping, or null when it is
 *  not a part release of a single-season series. A release parses as part P
 *  when it carries an explicit PART marker (S01.PART.02 → part 2) or when
 *  its season number is ≥ 2 while the series has a single season (S02 →
 *  part 2, the DVD-ordering convention — TMDb/TVDB aired order keeps the
 *  whole run as one season). Multi-season series always return null. */
export function partPackInfo(series: PartPackSeriesLike, parsed: ReleaseInfo): { partNumber: number; partSize: number } | null {
  if (series.seasons.length !== 1) return null;
  const total = series.seasons[0]?.episodes.length ?? 0;
  if (total < 2) return null;
  const partNumber = parsed.seasonPart ?? (parsed.season != null && parsed.season >= 2 ? parsed.season : null);
  if (partNumber == null || partNumber < 2) return null;
  const partSize = Math.ceil(total / partNumber);
  if (partSize < 1) return null;
  return { partNumber, partSize };
}

export function seasonEpisodeMatches(
  parsed: ReleaseInfo,
  seasonNumber: number,
  episodeNumber?: number | null,
  singleSeasonTotalEpisodes?: number | null
): boolean {
  if (parsed.season == null && episodeNumber === null) return true;
  const partNumber = parsed.seasonPart ?? (parsed.season != null && parsed.season !== seasonNumber ? parsed.season : null);
  if (partNumber != null && partNumber >= 2 && singleSeasonTotalEpisodes != null) {
    const { start, end } = partPackEpisodeRange(singleSeasonTotalEpisodes, partNumber);
    if (episodeNumber != null) return episodeNumber >= start && episodeNumber <= end;
    return true;
  }
  if (parsed.season !== seasonNumber) return false;
  if (episodeNumber != null) return parsed.episode === episodeNumber;
  return true;
}
