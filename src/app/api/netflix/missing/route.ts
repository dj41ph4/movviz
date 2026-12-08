import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { getUserById } from "@/lib/auth/store";
import type { User } from "@/lib/auth/types";
import { getMissingRequestJob, importedTitles, missingImportedTitles, startMissingRequestJob } from "@/lib/netflix/missingTitles";

export const dynamic = "force-dynamic";

const MAX_ITEMS = 2000;

/** The caller themself, or — for whoever manages requests — another
 *  profile (?userId=), to send that person's imported titles for them. */
function target(caller: User, userId: string | null): { user: User; onBehalf: boolean } | "forbidden" | "not_found" {
  if (!userId || userId === caller.id) return { user: caller, onBehalf: false };
  if (caller.role !== "admin" && !caller.canManageRequests) return "forbidden";
  const user = getUserById(userId);
  return user ? { user, onBehalf: true } : "not_found";
}

/** Titles imported from Netflix (or LifeHub) that Movviz doesn't hold yet,
 *  plus the progress of a batch of requests already sent. */
export async function GET(req: NextRequest) {
  const caller = requireUser(req);
  if (!caller) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const t = target(caller, req.nextUrl.searchParams.get("userId"));
  if (t === "forbidden") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (t === "not_found") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const titles = await missingImportedTitles(t.user.id);
  return NextResponse.json({ titles, job: getMissingRequestJob(t.user.id) });
}

/** Sends the chosen titles as requests, in the background. Only titles
 *  that really come from this person's import are accepted. */
export async function POST(req: NextRequest) {
  const caller = requireUser(req);
  if (!caller) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null) as { userId?: unknown; items?: unknown } | null;
  const t = target(caller, typeof body?.userId === "string" ? body.userId : null);
  if (t === "forbidden") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (t === "not_found") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const raw = Array.isArray(body?.items) ? body.items.slice(0, MAX_ITEMS) : [];
  const imported = new Set(importedTitles(t.user.id).map((x) => `${x.type}:${x.tmdbId}`));
  const items = raw.flatMap((i: unknown): { type: "movie" | "series"; tmdbId: number }[] => {
    const it = i as { type?: unknown; tmdbId?: unknown };
    const type = it?.type === "movie" ? "movie" as const : it?.type === "series" ? "series" as const : null;
    const tmdbId = Number(it?.tmdbId);
    return type && Number.isInteger(tmdbId) && imported.has(`${type}:${tmdbId}`) ? [{ type, tmdbId }] : [];
  });
  if (items.length === 0) return NextResponse.json({ error: "no_items" }, { status: 400 });
  const started = startMissingRequestJob(t.user, items, t.onBehalf ? caller : undefined);
  if (!started) return NextResponse.json({ error: "already_running" }, { status: 409 });
  return NextResponse.json({ ok: true, count: items.length });
}
