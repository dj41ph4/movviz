import { withUserContextDb } from "@/lib/userContext/database";
import { getMovieByTmdbId, getSeriesByTmdbId } from "@/lib/library/store";
import { loadRequests, updateRequest } from "@/lib/requests/store";
import { addMovieToLibrary } from "@/lib/library/autoGrab";
import { addSeriesToLibrary } from "@/lib/library/autoGrabSeries";
import { queueAcquisition } from "@/lib/requests/queueAcquisition";
import { logActivity } from "@/lib/activity/store";
import type { MediaRequest } from "@/lib/requests/types";
import { isBlocked } from "@/lib/blocklist/store";
import { getMovie, getSeries } from "@/lib/metadata/tmdb";
import { mapWithConcurrency } from "@/lib/metadata/resolveTitle";
import { requestMedia } from "@/lib/requests/requestMedia";
import type { User } from "@/lib/auth/types";

/**
 * Titles a person watched elsewhere (Netflix export, and LifeHub, which
 * share the `external_import` source) that Movviz doesn't hold yet — what
 * the import screen proposes to download. Rebuilt from the watch ledger,
 * not from the import job (in memory, gone on restart), so an import made
 * weeks ago is offered just the same.
 *
 * A title is left out when the library already has it, it is on the
 * blocklist, or anyone already asked for it — pending, approved, or
 * declined by an admin (never offered again behind their back).
 */
export interface MissingTitle {
  type: "movie" | "series";
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  /** Last time it was watched elsewhere, ms. */
  watchedAt: number | null;
}

interface ImportedRow { tmdb_id: number; media_type: string; title: string | null; last_at: number | null }

export function importedTitles(userId: string): { type: "movie" | "series"; tmdbId: number; title: string; watchedAt: number | null }[] {
  const rows = withUserContextDb((db) => db.prepare(`
    SELECT tmdb_id, media_type, MAX(title_snapshot) AS title, MAX(occurred_at) AS last_at
    FROM context_events
    WHERE user_id = ? AND source = 'external_import' AND event_type = 'watched_marked' AND tmdb_id IS NOT NULL
    GROUP BY tmdb_id, media_type
  `).all(userId) as unknown as ImportedRow[], [] as ImportedRow[]);
  const out = new Map<string, { type: "movie" | "series"; tmdbId: number; title: string; watchedAt: number | null }>();
  for (const r of rows) {
    const type = r.media_type === "movie" ? "movie" : "series";
    const key = `${type}:${r.tmdb_id}`;
    const prev = out.get(key);
    if (!prev || (r.last_at ?? 0) > (prev.watchedAt ?? 0)) out.set(key, { type, tmdbId: Number(r.tmdb_id), title: r.title ?? prev?.title ?? "", watchedAt: r.last_at ?? prev?.watchedAt ?? null });
  }
  return [...out.values()];
}

export async function missingImportedTitles(userId: string): Promise<MissingTitle[]> {
  const asked = new Set(loadRequests().map((r) => `${r.type}:${r.tmdbId}`));
  const candidates = importedTitles(userId).filter((t) =>
    !(t.type === "movie" ? getMovieByTmdbId(t.tmdbId) : getSeriesByTmdbId(t.tmdbId))
    && !isBlocked(t.type, t.tmdbId)
    && !asked.has(`${t.type}:${t.tmdbId}`));
  const withMeta = await mapWithConcurrency(candidates, 6, async (t): Promise<MissingTitle | null> => {
    const meta = t.type === "movie" ? await getMovie(t.tmdbId).catch(() => null) : await getSeries(t.tmdbId).catch(() => null);
    // Gone from TMDb: nothing a download could find either.
    if (!meta) return null;
    return { type: t.type, tmdbId: t.tmdbId, title: meta.title || t.title, year: meta.year ?? null, posterPath: meta.posterPath ?? null, watchedAt: t.watchedAt };
  });
  return withMeta
    .filter((t): t is MissingTitle => t != null)
    .sort((a, b) => (b.watchedAt ?? 0) - (a.watchedAt ?? 0));
}

/**
 * Asking for a batch: one title at a time through requestMedia, the single
 * rule for every ask (admin / auto-approved → added and searched; otherwise
 * a pending request for an admin). In the background, like the import
 * itself: a few hundred titles each need TMDb and the library.
 */
export interface MissingRequestJob {
  status: "running" | "done";
  current: number;
  total: number;
  added: number;
  pending: number;
  skipped: number;
  failed: number;
  quotaReached: boolean;
}

const g = globalThis as typeof globalThis & { __movvizNetflixMissingJobs?: Map<string, MissingRequestJob> };
const jobs: Map<string, MissingRequestJob> = (g.__movvizNetflixMissingJobs ??= new Map());

export function getMissingRequestJob(userId: string): MissingRequestJob | null {
  return jobs.get(userId) ?? null;
}

/** Same steps as approving from the Requests menu (requests/[id]/approve). */
async function approveRequest(request: MediaRequest, approver: User): Promise<boolean> {
  const result = request.type === "series"
    ? await addSeriesToLibrary(request.tmdbId, undefined, request.seasonNumbers, { skipSearch: true })
    : await addMovieToLibrary(request.tmdbId, undefined, { skipSearch: true });
  if ("error" in result) return false;
  const item = "movie" in result ? result.movie : result.series;
  updateRequest(request.id, { status: "approved", decidedAt: Date.now(), decidedBy: approver.username });
  queueAcquisition(request.type, item, request.seriesPart);
  logActivity("approved", approver.username, request.title, "/requests");
  return true;
}

/**
 * `user` is the person the requests belong to (their name in Requests,
 * their quota and rights). `approver`, an admin sending them on that
 * person's behalf, approves each new request right away, as they would one
 * by one in the Requests menu.
 */
export function startMissingRequestJob(user: User, items: { type: "movie" | "series"; tmdbId: number }[], approver?: User): boolean {
  if (jobs.get(user.id)?.status === "running") return false;
  const job: MissingRequestJob = { status: "running", current: 0, total: items.length, added: 0, pending: 0, skipped: 0, failed: 0, quotaReached: false };
  jobs.set(user.id, job);
  const startedAt = Date.now();
  void (async () => {
    for (const item of items) {
      if (job.quotaReached) { job.skipped++; job.current++; continue; }
      try {
        const result = await requestMedia(user, item.type, item.tmdbId, undefined, undefined, { queueSearch: true });
        if ("added" in result) job.added++;
        else if ("quotaReached" in result) { job.quotaReached = true; job.skipped++; }
        else if ("error" in result) job.failed++;
        // A pending request created by this very run is a new ask; one that
        // already existed (or anything already handled) is skipped.
        else {
          const fresh = "pendingRequest" in result && result.pendingRequest && result.pendingRequest.createdAt >= startedAt ? result.pendingRequest : null;
          if (!fresh) job.skipped++;
          else if (approver && await approveRequest(fresh, approver)) job.added++;
          else job.pending++;
        }
      } catch {
        job.failed++;
      }
      job.current++;
    }
    job.status = "done";
  })();
  return true;
}
