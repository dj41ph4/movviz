import { NextRequest, NextResponse } from "next/server";
import { requireUser, requestKey } from "@/lib/auth/guard";
import { canCompleteMissing } from "@/lib/auth/permissions";
import { searchAndGrabSeries } from "@/lib/library/autoGrabSeries";
import { getSeries } from "@/lib/library/store";
import { enqueueJob } from "@/lib/jobs/queue";
import { runUnrestricted } from "@/lib/library/unrestricted";
import { BLEACH_TMDB_ID, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";
import { parseBleachSeriesPart } from "@/lib/library/bleachScope";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Manual "search this series" trigger — searches every monitored season
 *  that still has missing episodes. Queued (see the movie search route for
 *  why) instead of holding the request open for the whole search+grab. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Complétion d'un manquant : admins et utilisateurs en acceptation automatique uniquement.
  if (!canCompleteMissing(user)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { id } = await params;
  const series = getSeries(id);
  if (!series) return NextResponse.json({ error: "series not found" }, { status: 404 });
  if (needsBleachRepair(series)) return NextResponse.json({ error: "bleach_repair_required" }, { status: 409 });
  const body = await req.json().catch(() => ({}));
  const seriesPart = parseBleachSeriesPart(body.seriesPart);
  if (body.seriesPart != null && (!seriesPart || series.tmdbId !== BLEACH_TMDB_ID)) return NextResponse.json({ error: "invalid_series_part" }, { status: 400 });

  // Téléchargement sans restriction : ignore les mots interdits. Admins uniquement.
  const unrestricted = body.unrestricted === true && !requestKey(req); // Ignoré pour une clé API (docs/API_CONTRAT.md § 4.4).
  if (unrestricted && user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  enqueueJob("qualityUpgrade", `Recherche${unrestricted ? " sans restriction" : ""} : ${series.title}`, 1, async (setProgress) => {
    const run = () => searchAndGrabSeries(id, { seriesPart: seriesPart ?? undefined });
    await (unrestricted ? runUnrestricted(run) : run());
    setProgress(1, 1);
  }, `series-search-${id}-${seriesPart ?? "all"}${unrestricted ? "-free" : ""}`);
  return NextResponse.json({ queued: true });
}
