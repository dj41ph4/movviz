/**
 * Personal API keys — what each key "usage" opens. Single source of truth for
 * the access check (proxy + requireUser) AND for the API documentation
 * (docs/API_CONTRAT.md, the Profile page, openapi.json). A route that is not
 * listed here is refused to every key, whatever its usage: deny by default.
 *
 * Pure module (no fs, no Next imports): the proxy imports it too.
 */

export const KEY_USAGES = ["extension", "lifehub", "read", "assistant", "full", "admin"] as const;
export type KeyUsage = (typeof KEY_USAGES)[number];

/** Keys created before usages existed only ever worked for the extension (the
 *  proxy blocked everything else) and were documented for LifeHub. */
export const LEGACY_KEY_USAGES: KeyUsage[] = ["extension", "lifehub"];

/** Usages a non-admin account may not give a key. */
export const ADMIN_ONLY_USAGES: KeyUsage[] = ["admin"];

/** Usages that must carry an expiry, and the default one offered (days). */
export const USAGE_EXPIRY: Partial<Record<KeyUsage, { required: boolean; defaultDays: number }>> = {
  assistant: { required: false, defaultDays: 30 },
  admin: { required: true, defaultDays: 30 },
};

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Account right the route itself enforces (documentation only — the route stays the judge). */
export type RouteRight = "user" | "admin" | "completeMissing" | "manageRequests" | "collectionOwner";

export interface KeyRoute {
  /** Stable id, also the i18n key of the route's description. */
  id: string;
  method: HttpMethod;
  /** Next.js-style template: `[param]` matches exactly one path segment. */
  path: string;
  usages: readonly KeyUsage[];
  right: RouteRight;
  /** Contract section the route belongs to. */
  group: "extension" | "lifehub" | "read" | "actions" | "deletions" | "admin" | "keys";
}

const ALL: KeyUsage[] = [...KEY_USAGES];
const READ: KeyUsage[] = ["read", "assistant", "full", "admin"];
const ACT: KeyUsage[] = ["assistant", "full", "admin"];
/**
 * Deletions. `assistant` joins this list only together with the confirmation
 * flow (contract § 6): until a deletion asked by the assistant is held for a
 * human confirmation, the assistant must not reach these routes at all.
 */
const DEL: KeyUsage[] = ["full", "admin"];
const ADM: KeyUsage[] = ["admin"];

export const KEY_ROUTES: readonly KeyRoute[] = [
  // Who am I — every usage.
  { id: "keysMe", method: "GET", path: "/api/keys/me", usages: ALL, right: "user", group: "keys" },
  { id: "keysOpenapi", method: "GET", path: "/api/keys/openapi", usages: ALL, right: "user", group: "keys" },

  // 4.1 Extension
  { id: "extensionMe", method: "GET", path: "/api/extension/me", usages: ["extension"], right: "user", group: "extension" },
  { id: "extensionLookup", method: "GET", path: "/api/extension/lookup", usages: ["extension"], right: "user", group: "extension" },
  { id: "extensionRequest", method: "POST", path: "/api/extension/request", usages: ["extension"], right: "user", group: "extension" },

  // 4.2 LifeHub
  { id: "lifehubExport", method: "GET", path: "/api/lifehub/export", usages: ["lifehub"], right: "user", group: "lifehub" },
  { id: "lifehubImportStatus", method: "GET", path: "/api/lifehub/import", usages: ["lifehub"], right: "user", group: "lifehub" },
  { id: "lifehubImport", method: "POST", path: "/api/lifehub/import", usages: ["lifehub"], right: "user", group: "lifehub" },

  // 4.3 Read
  { id: "metadataSearch", method: "GET", path: "/api/metadata/search", usages: READ, right: "user", group: "read" },
  { id: "metadataDetail", method: "GET", path: "/api/metadata/detail", usages: READ, right: "user", group: "read" },
  { id: "metadataSeason", method: "GET", path: "/api/metadata/season", usages: READ, right: "user", group: "read" },
  { id: "metadataTrending", method: "GET", path: "/api/metadata/trending", usages: READ, right: "user", group: "read" },
  { id: "metadataDiscover", method: "GET", path: "/api/metadata/discover", usages: READ, right: "user", group: "read" },
  { id: "metadataRecommendations", method: "GET", path: "/api/metadata/recommendations", usages: READ, right: "user", group: "read" },
  { id: "libraryMovies", method: "GET", path: "/api/library/movies", usages: READ, right: "user", group: "read" },
  { id: "libraryMovie", method: "GET", path: "/api/library/movies/[id]", usages: READ, right: "user", group: "read" },
  { id: "librarySeriesList", method: "GET", path: "/api/library/series", usages: READ, right: "user", group: "read" },
  { id: "librarySeries", method: "GET", path: "/api/library/series/[id]", usages: READ, right: "user", group: "read" },
  { id: "librarySeriesNext", method: "GET", path: "/api/library/series/[id]/next", usages: READ, right: "user", group: "read" },
  { id: "watchStatus", method: "GET", path: "/api/watch-status", usages: READ, right: "user", group: "read" },
  { id: "continueWatching", method: "GET", path: "/api/playback/continue-watching", usages: READ, right: "user", group: "read" },
  { id: "watchHistory", method: "GET", path: "/api/profile/watch-history", usages: READ, right: "user", group: "read" },
  { id: "watchlist", method: "GET", path: "/api/watchlist", usages: READ, right: "user", group: "read" },
  { id: "collections", method: "GET", path: "/api/collections", usages: READ, right: "user", group: "read" },
  { id: "collection", method: "GET", path: "/api/collections/[id]", usages: READ, right: "collectionOwner", group: "read" },
  { id: "calendar", method: "GET", path: "/api/calendar", usages: READ, right: "user", group: "read" },
  { id: "requests", method: "GET", path: "/api/requests", usages: READ, right: "user", group: "read" },
  { id: "activity", method: "GET", path: "/api/activity/v2", usages: READ, right: "user", group: "read" },
  { id: "downloadHistory", method: "GET", path: "/api/history", usages: READ, right: "user", group: "read" },
  { id: "jobs", method: "GET", path: "/api/jobs", usages: READ, right: "user", group: "read" },

  // 4.4 Actions
  { id: "requestMovie", method: "POST", path: "/api/library/movies", usages: ACT, right: "user", group: "actions" },
  { id: "requestSeries", method: "POST", path: "/api/library/series", usages: ACT, right: "user", group: "actions" },
  { id: "searchMovie", method: "POST", path: "/api/library/movies/[id]/search", usages: ACT, right: "completeMissing", group: "actions" },
  { id: "searchSeries", method: "POST", path: "/api/library/series/[id]/search", usages: ACT, right: "completeMissing", group: "actions" },
  { id: "searchSeason", method: "POST", path: "/api/library/series/[id]/season/[season]/search", usages: ACT, right: "completeMissing", group: "actions" },
  { id: "searchEpisode", method: "POST", path: "/api/library/series/[id]/episode/[season]/[episode]/search", usages: ACT, right: "completeMissing", group: "actions" },
  { id: "watchToggle", method: "POST", path: "/api/watch/toggle", usages: ACT, right: "user", group: "actions" },
  { id: "watchlistAdd", method: "POST", path: "/api/watchlist", usages: ACT, right: "user", group: "actions" },
  { id: "watchlistRemove", method: "DELETE", path: "/api/watchlist/[type]/[id]", usages: ACT, right: "user", group: "actions" },
  { id: "collectionItemAdd", method: "POST", path: "/api/collections/[id]/items/[libraryRef]", usages: ACT, right: "collectionOwner", group: "actions" },
  { id: "collectionItemRemove", method: "DELETE", path: "/api/collections/[id]/items/[libraryRef]", usages: ACT, right: "collectionOwner", group: "actions" },
  { id: "rate", method: "PUT", path: "/api/ai/ratings", usages: ACT, right: "user", group: "actions" },
  { id: "reportIssue", method: "POST", path: "/api/issues", usages: ACT, right: "user", group: "actions" },

  // 4.5 Deletions
  { id: "deleteMovie", method: "DELETE", path: "/api/library/movies/[id]", usages: DEL, right: "admin", group: "deletions" },
  { id: "deleteSeries", method: "DELETE", path: "/api/library/series/[id]", usages: DEL, right: "admin", group: "deletions" },
  { id: "deleteEpisode", method: "DELETE", path: "/api/library/series/[id]/episode/[season]/[episode]", usages: DEL, right: "admin", group: "deletions" },
  { id: "deleteMovieVersion", method: "DELETE", path: "/api/library/movies/[id]/versions/[versionId]", usages: DEL, right: "admin", group: "deletions" },
  { id: "deleteCollection", method: "DELETE", path: "/api/collections/[id]", usages: DEL, right: "collectionOwner", group: "deletions" },

  // 4.6 Administration — closed list.
  { id: "releaseSearch", method: "GET", path: "/api/indexers/search", usages: ADM, right: "admin", group: "admin" },
  { id: "releaseGrab", method: "POST", path: "/api/indexers/grab", usages: ADM, right: "admin", group: "admin" },
  { id: "requestApprove", method: "POST", path: "/api/requests/[id]/approve", usages: ADM, right: "manageRequests", group: "admin" },
  { id: "requestDecline", method: "POST", path: "/api/requests/[id]/decline", usages: ADM, right: "manageRequests", group: "admin" },
];

/** Never reachable with a key, whatever its usage (contract § 3). Checked by a test against KEY_ROUTES. */
export const NEVER_KEY_PATH_PREFIXES = [
  "/api/profile/tokens",
  "/api/profile/password",
  "/api/profile/local-login",
  "/api/danger-zone",
  "/api/system/reset",
  "/api/confirmations/confirm",
  "/api/auth",
] as const;

function templateMatches(template: string, pathname: string): boolean {
  const t = template.split("/");
  const p = pathname.replace(/\/+$/, "").split("/");
  if (t.length !== p.length) return false;
  for (let i = 0; i < t.length; i++) {
    if (/^\[[^\].]+\]$/.test(t[i])) {
      if (!p[i]) return false;
      continue;
    }
    if (t[i] !== p[i]) return false;
  }
  return true;
}

export function findKeyRoute(method: string, pathname: string): KeyRoute | null {
  const m = method.toUpperCase() === "HEAD" ? "GET" : method.toUpperCase();
  return KEY_ROUTES.find((r) => r.method === m && templateMatches(r.path, pathname)) ?? null;
}

export function normalizeUsages(raw: unknown): KeyUsage[] {
  if (!Array.isArray(raw)) return [...LEGACY_KEY_USAGES];
  const out = raw.filter((u): u is KeyUsage => (KEY_USAGES as readonly string[]).includes(u as string));
  return [...new Set(out)];
}

/** Does a key carrying these usages open this route? */
export function keyAllows(usages: readonly KeyUsage[], method: string, pathname: string): boolean {
  if (NEVER_KEY_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  const route = findKeyRoute(method, pathname);
  return !!route && route.usages.some((u) => usages.includes(u));
}
