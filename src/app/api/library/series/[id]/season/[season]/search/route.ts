import { NextRequest, NextResponse } from "next/server";
import { requireUser, requestKey } from "@/lib/auth/guard";
import { canCompleteMissing } from "@/lib/auth/permissions";
import { searchAndGrabSeason, withSearchLock } from "@/lib/library/autoGrabSeries";
import { getSeries, updateSeries } from "@/lib/library/store";
import { enqueueJob } from "@/lib/jobs/queue";
import { runUnrestricted } from "@/lib/library/unrestricted";
import { BLEACH_TMDB_ID, needsBleachRepair } from "@/lib/metadata/bleachEpisodeOrder";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string; season: string }> };

/** Manual "search this season" trigger — tries a pack, falls back per
 *  episode. Queued (see the movie search route for why) instead of holding
 *  the request open for the whole search+grab. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Complétion d'un manquant : admins et utilisateurs en acceptation automatique uniquement.
  if (!canCompleteMissing(user)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { id, season } = await params;
  const series = getSeries(id);
  if (!series) return NextResponse.json({ error: "series not found" }, { status: 404 });
  // Un utilisateur ne complète qu'une saison où il manque réellement quelque chose ; le reste est réservé aux admins.
  if (user.role !== "admin" && !series.seasons.find((s) => s.seasonNumber === Number(season))?.episodes.some((e) => e.status === "missing")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (needsBleachRepair(series)) return NextResponse.json({ error: "bleach_repair_required" }, { status: 409 });
  const body = await req.json().catch(() => ({}));
  const bleachPart = body.bleachPart == null ? undefined : Number(body.bleachPart);
  if (bleachPart != null && (series.tmdbId !== BLEACH_TMDB_ID || Number(season) !== 17 || !Number.isInteger(bleachPart) || bleachPart < 1 || bleachPart > 4)) return NextResponse.json({ error: "invalid_series_part" }, { status: 400 });

  // Téléchargement sans restriction : ignore les mots interdits. Admins uniquement.
  const unrestricted = body.unrestricted === true && !requestKey(req); // Ignoré pour une clé API (docs/API_CONTRAT.md § 4.4).
  if (unrestricted && user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  enqueueJob("qualityUpgrade", `Recherche${unrestricted ? " sans restriction" : ""} : ${series.title} — S${season}`, 1, async (setProgress) => {
    const run = () => withSearchLock(`series:${id}`, async () => {
      // « Compléter la saison » remet sous surveillance les épisodes manquants.
      const current = getSeries(id);
      const target = current?.seasons.find((s) => s.seasonNumber === Number(season));
      if (current && target && current.tmdbId !== BLEACH_TMDB_ID && target.episodes.some((e) => e.status === "missing")) {
        if (!current.monitored || !target.monitored || target.episodes.some((e) => e.status === "missing" && !e.monitored)) {
          updateSeries(id, {
            monitored: true,
            seasons: current.seasons.map((s) => s !== target ? s : {
              ...s,
              monitored: true,
              episodes: s.episodes.map((e) => e.status === "missing" && !e.monitored ? { ...e, monitored: true } : e),
            }),
          });
        }
      }
      return searchAndGrabSeason(id, Number(season), { bleachPart });
    });
    await (unrestricted ? runUnrestricted(run) : run());
    setProgress(1, 1);
  }, `season-search-${id}-${season}-${bleachPart ?? "all"}${unrestricted ? "-free" : ""}`);
  return NextResponse.json({ queued: true });
}
