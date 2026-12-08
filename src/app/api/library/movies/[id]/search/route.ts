import { NextRequest, NextResponse } from "next/server";
import { requireUser, requestKey } from "@/lib/auth/guard";
import { canCompleteMissing } from "@/lib/auth/permissions";
import { searchAndGrabMovie } from "@/lib/library/autoGrab";
import { getMovie } from "@/lib/library/store";
import { enqueueJob } from "@/lib/jobs/queue";
import { runUnrestricted } from "@/lib/library/unrestricted";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/**
 * Manual "search now" trigger — same automation the add flow runs on its
 * own. Searching every configured indexer and grabbing the best release can
 * take several seconds; this used to hold the button's request open for the
 * whole thing, so the UI just sat there waiting. Queued instead: the button
 * gets an immediate response, and the movie's status flips to "searching"
 * (already visible via the library poll) the moment the job actually starts.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Complétion d'un manquant : admins et utilisateurs en acceptation automatique uniquement.
  if (!canCompleteMissing(user)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { id } = await params;
  const movie = getMovie(id);
  if (!movie) return NextResponse.json({ error: "movie not found" }, { status: 404 });
  // Un utilisateur peut demander la complétion d'un film manquant ; relancer la recherche d'un film déjà
  // présent revient à le remplacer par une meilleure version, ce qui reste réservé aux admins.
  if (user.role !== "admin" && movie.file) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  // Téléchargement sans restriction : ignore les mots interdits. Admins uniquement.
  const body = await req.json().catch(() => ({}));
  const unrestricted = body?.unrestricted === true && !requestKey(req); // Ignoré pour une clé API (docs/API_CONTRAT.md § 4.4).
  if (unrestricted && user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  enqueueJob("qualityUpgrade", `Recherche${unrestricted ? " sans restriction" : ""} : ${movie.title}`, 1, async (setProgress) => {
    await (unrestricted ? runUnrestricted(() => searchAndGrabMovie(id)) : searchAndGrabMovie(id));
    setProgress(1, 1);
  }, `movie-search-${id}${unrestricted ? "-free" : ""}`);
  return NextResponse.json({ queued: true });
}
