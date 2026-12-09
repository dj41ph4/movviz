import { NextRequest, NextResponse } from "next/server";
import { getEngineToken } from "@/lib/engine/token";
import { safeEqual } from "@/lib/auth/rateLimit";
import { decodeLibraryRef } from "@/lib/library/types";
import { libraryFilesImportedFrom } from "@/lib/library/importRetry";

export const dynamic = "force-dynamic";

/**
 * Appelé par le moteur pour un torrent terminé qu'il n'arrive pas à importer
 * lui-même (source disparue) : la bibliothèque a-t-elle déjà ses fichiers ?
 * Si oui, le moteur l'adopte comme importé au lieu de le laisser bloqué.
 * Lecture seule : ne modifie jamais la bibliothèque.
 */
export async function POST(req: NextRequest) {
  if (!safeEqual(req.headers.get("x-movviz-token"), getEngineToken())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const ref = decodeLibraryRef(String(body.libraryRef ?? ""));
  const infoHash = typeof body.infoHash === "string" ? body.infoHash.toLowerCase() : "";
  if (!ref || !/^[0-9a-f]{40}$/.test(infoHash)) return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  return NextResponse.json({ files: await libraryFilesImportedFrom(ref, infoHash) });
}
