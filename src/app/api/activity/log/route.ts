import { NextRequest, NextResponse } from "next/server";
import { getEngineToken } from "@/lib/engine/token";
import { safeEqual } from "@/lib/auth/rateLimit";
import { logActivityV2 } from "@/lib/activity/v2/store";
import { recordFailedRelease } from "@/lib/library/failedReleases";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!safeEqual(req.headers.get("x-movviz-token"), getEngineToken())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const raw = await req.json();
    // Le moteur envoie { type, data } : ses échecs d'import étaient ignorés
    // (aucune trace de la raison dans l'historique). On garde les échecs
    // seulement — ses autres événements (récupéré, import en cours) sont
    // déjà journalisés par la bibliothèque elle-même.
    const body = !raw?.kind && raw?.source === "engine" && raw?.type === "failed" && raw.data?.media
      ? { kind: "failed", ...raw.data, media: { ...raw.data.media, href: raw.data.media.href ?? "#" } }
      : raw;

    if (body.kind === "failed" && body.failure?.code === "no_peers_for_piece" && body.infoHash) {
      recordFailedRelease(body.infoHash);
    }

    // Le moteur envoie { type, data } : sans kind ni media, la ligne serait vide.
    if (!body.kind || !body.media) return NextResponse.json({ ok: true, ignored: true });

    const entry = logActivityV2({
      kind: body.kind,
      media: body.media,
      actor: body.actor ?? "system",
      release: body.release,
      download: body.download,
      import: body.import,
      failure: body.failure,
      metadata: body.metadata,
    });

    return NextResponse.json({ ok: true, entry });
  } catch (error) {
    console.error("[activity/log] error:", error);
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}