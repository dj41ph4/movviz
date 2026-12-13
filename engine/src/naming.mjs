import fs from "node:fs";
import path from "node:path";
import { CONFIG_DIR } from "./config.mjs";

/**
 * Movviz naming engine (engine-side mirror of src/lib/naming on the web app).
 * Parses a release name into structured metadata and renders user-defined
 * templates into sanitized folder/file names when a download completes.
 */

const NAMING_FILE = path.join(CONFIG_DIR, "naming.json");

export const DEFAULT_TEMPLATES = {
  enabled: true,
  movieFolder: "{title} ({year})",
  movieFile: "{title} ({year}) {quality} {videoCodec} {group}",
  seriesFolder: "{title}",
  seasonFolder: "Season {season:00}",
  episodeFile: "{title} - S{season:00}E{episode:00} {quality} {videoCodec} {group}",
  useDotsInsteadOfSpaces: false,
};

export function loadNamingTemplates() {
  try {
    const raw = JSON.parse(fs.readFileSync(NAMING_FILE, "utf8"));
    return { ...DEFAULT_TEMPLATES, ...raw };
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

/**
 * macOS writes an AppleDouble companion ("._Film.mkv", a few KB of Finder
 * metadata) next to every file it copies onto exFAT/FAT/SMB volumes: same
 * extension as the video, never a video. Every file selection skips them.
 */
export function isAppleDouble(p) {
  return /(?:^|[\\/])\._[^\\/]*$/.test(p);
}

export const VIDEO_EXT_RE = /\.(mkv|mp4|avi|ts|m2ts|wmv|mov|webm|flv)$/i;

const RESOLUTION_RE = /\b(4320p|2160p|1080p|720p|480p)\b/i;
const SOURCE_RE = /\b(BluRay|Blu-Ray|BDRemux|REMUX|BDRip|BRRip|WEB-?DL|WEBRip|HDTV|PDTV|SDTV|DVDRip|DVD|CAM|TS)\b/i;
const VIDEO_CODEC_RE = /\b(x265|x264|H ?265|H ?264|HEVC|AVC10|AVC|XviD|DivX)\b/i;
const AUDIO_CODEC_RE = /\b(Atmos|DDP?5[. ]?1|DD5[. ]?1|DTS-?HD|DTS-X|DTS|TrueHD|FLAC|AAC2[. ]?0|AAC|AC3|EAC3|OPUS)\b/i;
const HDR_RE = /\b(HDR10\+?|Dolby\s?Vision|DV|HLG|HDR)\b/i;
// Combined multi-episode file, tried before the plain single-episode
// pattern: S04E01E02, S04E01-E02, and S04E01-02 all match, capturing both
// episode numbers. The suffix requires an explicit "-" or "E" separator (not
// just bare digits) — without that, greedy backtracking on the first \d{1,3}
// would misparse an ordinary two-digit episode like "S04E03" as episode 0
// ranging to 3. A normal "S04E01.1080p..." has no such separator right after
// the number, so it correctly falls through to SEASON_EPISODE_RE below.
const SEASON_EPISODE_RANGE_RE = /\bS(\d{1,2})E(\d{1,3})(?:-E?|E)(\d{1,3})\b/i;
const SEASON_EPISODE_RE = /\bS(\d{1,2})E(\d{1,3})\b/i;
const ALT_SEASON_EPISODE_RE = /\b(\d{1,2})x(\d{1,3})\b/;
const SEASON_ONLY_RE = /\bS(\d{1,2})\b/i;
// Keep in sync with SPECIAL_EPISODE_RE in src/lib/naming/parser.ts — anime
// specials/OVAs rarely carry a literal S00Exx marker ("OVA1", "SP03", etc.),
// checked only as a fallback after the normal SxxExx patterns fail. Trailing
// number optional for OVA/OAV/OAD/Special (many releases never number their
// single one); "SP" alone stays digit-required, too collision-prone bare.
const SPECIAL_EPISODE_RE = /\b(?:OVAs?|OAVs?|OADs?|Specials?)\.?\s?(\d{1,3})?\b|\bSPs?\.?\s?(\d{1,3})\b/i;
const YEAR_RE = /\b(19|20)\d{2}\b/;

function firstMatchIndex(source, patterns) {
  let min = source.length;
  for (const re of patterns) {
    if (!re) continue;
    const m = source.match(re);
    if (m && m.index != null && m.index < min) min = m.index;
  }
  return min;
}

/** Parse a scene-style release name into structured metadata. */
export function parseRelease(rawName) {
  let s = rawName.replace(VIDEO_EXT_RE, "");

  let group = null;
  const groupMatch = s.match(/-([A-Za-z0-9]+)$/);
  if (groupMatch) {
    group = groupMatch[1];
    s = s.slice(0, groupMatch.index);
  }

  const resolution = s.match(RESOLUTION_RE)?.[0]?.toLowerCase() ?? null;
  const source = s.match(SOURCE_RE)?.[0] ?? null;
  const videoCodec = s.match(VIDEO_CODEC_RE)?.[0] ?? null;
  const audioCodec = s.match(AUDIO_CODEC_RE)?.[0] ?? null;
  const hdr = s.match(HDR_RE)?.[0] ?? null;

  let season = null;
  let episode = null;
  let episodeEnd = null;
  const range = s.match(SEASON_EPISODE_RANGE_RE);
  if (range && range[3] !== range[2]) {
    season = parseInt(range[1], 10);
    episode = parseInt(range[2], 10);
    episodeEnd = parseInt(range[3], 10);
  } else {
    const se = s.match(SEASON_EPISODE_RE) ?? s.match(ALT_SEASON_EPISODE_RE);
    if (se) {
      season = parseInt(se[1], 10);
      episode = parseInt(se[2], 10);
    } else {
      const seasonOnly = s.match(SEASON_ONLY_RE);
      if (seasonOnly) {
        season = parseInt(seasonOnly[1], 10);
      } else {
        const special = s.match(SPECIAL_EPISODE_RE);
        if (special) {
          season = 0;
          episode = special[1] ? parseInt(special[1], 10) : special[2] ? parseInt(special[2], 10) : 1;
        }
      }
    }
  }

  const year = s.match(YEAR_RE)?.[0] ?? null;

  const titleEnd = firstMatchIndex(s, [
    SEASON_EPISODE_RE,
    ALT_SEASON_EPISODE_RE,
    SEASON_ONLY_RE,
    SPECIAL_EPISODE_RE,
    year ? new RegExp(year) : null,
    resolution ? new RegExp(resolution, "i") : null,
  ]);

  const title = s.slice(0, titleEnd).replace(/[._]/g, " ").replace(/\s+/g, " ").trim();

  return {
    title: title || rawName,
    year,
    season,
    episode,
    episodeEnd,
    episodeTitle: null,
    resolution,
    source,
    videoCodec,
    audioCodec,
    hdr,
    group,
  };
}

/**
 * Plex reads an id written at the end of a show folder, « Title (2009) {tmdb-61709} »,
 * and matches that show instead of guessing from the name (it took the
 * « Dragon Ball GT FAN-CUT » folder for the official Dragon Ball GT). The web
 * appends it to the title it sends; it belongs to the folder only, never to
 * the file names.
 */
const PLEX_ID_HINT_RE = /\s*\{(?:tmdb|tvdb|imdb)-[^{}]+\}\s*$/i;

/**
 * Numbers in a file name that are never an episode number: CRC, resolution,
 * video codec, bit depth, audio codec and layout, year, version. Read as an
 * episode, « x265.10bits » filed a five-episode compilation as episode 10
 * (Dragon Ball Z FUSION S09, 2026-11-30).
 */
const TECHNICAL_NUMBER_RE = /\[[0-9a-f]{8}\]|\b(?:2160|1440|1080|720|576|480)[pi]\b|\b(?:x|h)[ .]?26[45]\b|\b(?:12|10|8)[ -]?bits?\b|(?<!\d)[257]\.[01](?!\d)|\b(?:e-?)?ac-?3\b|\bmp3\b|\b(?:19|20)\d{2}\b|\bv\d\b/gi;

export function stripTechnicalNumbers(name) {
  return String(name ?? "").replace(VIDEO_EXT_RE, "").replace(TECHNICAL_NUMBER_RE, " ");
}

/**
 * A file holding three or more episodes in a row, « …FUSION.254-258… » : it is
 * no single episode of the library, so no number in its name may place it.
 * A two-episode file (« 01-02 ») keeps its former behaviour.
 */
export function isEpisodeRangeCompilation(name) {
  const clean = stripTechnicalNumbers(name);
  for (const m of clean.matchAll(/(?<![\p{L}\p{N}])(\d{1,4})-(\d{1,4})(?![\p{L}\p{N}])/gu)) {
    const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
    if (a >= 1 && b - a >= 2 && b - a <= 50) return true;
  }
  return false;
}

/** Same series of one franchise as src/lib/library/matching.ts (FRANCHISE_SERIES). */
const FRANCHISE_SERIES = [
  ["Dragon Ball"],
  ["Dragon Ball Z"],
  ["Dragon Ball GT"],
  ["Dragon Ball Super"],
  ["Dragon Ball Z Kai", "Dragon Ball Kai"],
  ["Dragon Ball Daima"],
  ["Super Dragon Ball Heroes", "Dragon Ball Heroes"],
  ["Dragon Ball Super Beerus"],
].map((names) => new Set(names.map(normalizeFranchiseTitle)));

function normalizeFranchiseTitle(s) {
  return String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").replace(/^(the|a|an)\s+/, "").trim();
}

/**
 * A file of a pack that sits under (or is named after) ANOTHER series of the
 * franchise than the one grabbed: « Dragon.Ball.INTEGRALE.DB.DBZ.GT/Dragon
 * Ball Z/Saison 1/Dragon Ball Z - S01E01.mkv » is never Dragon Ball S01E01.
 */
export function isForeignFranchiseFile(filePath, seriesTitle) {
  const own = normalizeFranchiseTitle(splitPlexIdHint(seriesTitle ?? "").title);
  if (!own) return false;
  const segments = String(filePath ?? "").split(/[\\/]/).filter(Boolean);
  for (const segment of segments) {
    const raw = normalizeFranchiseTitle(segment.replace(VIDEO_EXT_RE, ""));
    const title = normalizeFranchiseTitle(parseRelease(segment).title);
    let sibling = null, siblingLength = 0;
    for (const names of FRANCHISE_SERIES) {
      for (const name of names) {
        if (name.length > siblingLength && (title === name || title.startsWith(`${name} `))) { sibling = names; siblingLength = name.length; }
      }
    }
    if (!sibling || sibling.has(own)) continue;
    // « -CUT » reads as a release group: the raw name keeps « FAN-CUT ».
    const ownLength = [title, raw].some((t) => t === own || t.startsWith(`${own} `)) ? own.length : 0;
    if (siblingLength > ownLength) return true;
  }
  return false;
}

/** Every number of a season-less file name that may be its episode number. */
export function looseEpisodeNumbers(name) {
  if (isEpisodeRangeCompilation(name)) return [];
  return [...stripTechnicalNumbers(name).matchAll(/(\d+)/g)].map((m) => parseInt(m[1], 10));
}
export function splitPlexIdHint(title) {
  const m = typeof title === "string" ? title.match(PLEX_ID_HINT_RE) : null;
  return m ? { title: title.slice(0, m.index), hint: m[0].trim() } : { title, hint: null };
}

export function buildContext(info) {
  const quality = [info.source, info.resolution].filter(Boolean).join(" ");
  return { ...info, quality };
}

const TOKEN_RESOLVERS = {
  title: (c) => c.title,
  year: (c) => c.year,
  season: (c) => c.season,
  episode: (c) => c.episode,
  episodeTitle: (c) => c.episodeTitle,
  quality: (c) => c.quality,
  resolution: (c) => c.resolution,
  source: (c) => c.source,
  videoCodec: (c) => c.videoCodec,
  audioCodec: (c) => c.audioCodec,
  hdr: (c) => c.hdr,
  group: (c) => c.group,
};

const TOKEN_RE = /\{([a-zA-Z]+)(?::(0+))?\}/g;
// A bracket/paren pair with nothing but whitespace inside — left behind when
// the token it wrapped (e.g. "({year})") resolved to "".
const EMPTY_GROUP_RE = /[([]\s*[)\]]/g;

export function renderTemplate(template, ctx) {
  const rendered = template.replace(TOKEN_RE, (_match, key, pad) => {
    const resolver = TOKEN_RESOLVERS[key];
    if (!resolver) return "";
    const value = resolver(ctx);
    if (value === null || value === undefined || value === "") return "";
    if (pad) return String(value).padStart(pad.length, "0");
    return String(value);
  });
  return rendered.replace(EMPTY_GROUP_RE, "").replace(EMPTY_GROUP_RE, "");
}

const WINDOWS_ILLEGAL = /[<>:"/\\|?*\x00-\x1f]/g;
const POSIX_ILLEGAL = /[/\x00]/g;

export function sanitizeSegment(segment, useDots = false) {
  let s = segment.replace(process.platform === "win32" || process.platform === "darwin" ? WINDOWS_ILLEGAL : POSIX_ILLEGAL, "");
  if (useDots) s = s.replace(/[()[\]{}]/g, "");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/[. ]+$/, "");
  if (useDots) s = s.replace(/ /g, ".");
  return s || "untitled";
}

export function renderSegment(template, ctx, useDots = false) {
  return sanitizeSegment(renderTemplate(template, ctx), useDots);
}
