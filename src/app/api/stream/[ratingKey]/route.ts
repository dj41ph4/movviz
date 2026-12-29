import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { loadPlexConfig } from "@/lib/plex/store";
import { safePlexUrl } from "@/lib/plex/safeUrl";
import { getStreamCacheTtl } from "@/lib/settings/betaPlayer";
import { plexClientHeaders } from "@/lib/player/plexStream";
import { pickPlexMedia, type PlexMediaLike } from "@/lib/player/plexMedia";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ ratingKey: string }> };

/** Resolve CORS origin from the referer (preferred) then the Origin header, else "null". */
function corsOrigin(req: NextRequest): string {
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const u = new URL(referer);
      return `${u.protocol}//${u.host}`;
    } catch {
      /* fallthrough */
    }
  }
  return req.headers.get("origin") || "null";
}

export async function GET(req: NextRequest, context: Ctx) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { ratingKey } = await context.params;

  const cfg = loadPlexConfig();
  if (!cfg.hostname || !cfg.adminToken) {
    return NextResponse.json({ error: "plex_not_configured" }, { status: 400 });
  }

  const base = safePlexUrl(`${cfg.useSsl ? "https" : "http"}://${cfg.hostname}:${cfg.port}`);
  if (!base) return NextResponse.json({ error: "invalid_plex_url" }, { status: 500 });
  const token = cfg.adminToken;
  const clientId = `movviz-${user.id}`;
  const headers = plexClientHeaders(token, clientId);

  try {
    const metaUrl = `${base}/library/metadata/${ratingKey}`;
    const metaRes = await fetch(metaUrl, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!metaRes.ok) {
      const body = await metaRes.text().catch(() => "");
      console.error("[stream direct] metadata fetch failed", ratingKey, metaRes.status, body.slice(0, 500));
      return NextResponse.json({ error: "metadata_fetch_failed" }, { status: 502 });
    }

    const data = await metaRes.json();
    const metadata = data?.MediaContainer?.Metadata?.[0];
    if (!metadata) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    // `mediaId` : autre version du même titre (relais 1080p). Absent : la première.
    const media = pickPlexMedia(metadata.Media as PlexMediaLike[] | undefined, req.nextUrl.searchParams.get("mediaId"));
    const part = media?.Part?.[0];
    if (!media || (!part?.id && !part?.key)) {
      return NextResponse.json({ error: "no_media_part" }, { status: 404 });
    }

    // Prefer the part key Plex itself advertises (handles multi-part / odd paths)
    const streamPath = typeof part.key === "string" && part.key.startsWith("/")
      ? part.key
      : `/library/parts/${part.id}/file.${media.container || "mp4"}`;
    const streamUrl = `${base}${streamPath}`;

    const plexHeaders: Record<string, string> = { ...headers };
    const range = req.headers.get("range");
    if (range) plexHeaders["range"] = range;

    const cacheTtl = getStreamCacheTtl();

    // Le délai ne porte que sur l'ouverture (réponse de Plex), jamais sur le
    // corps : un AbortSignal.timeout() coupait toute lecture au bout de 5 min
    // — pause un peu longue, ou gros fichier dont une seule connexion dure
    // tout le film. Le flux ne s'arrête que si le client se déconnecte.
    const upstream = new AbortController();
    const openTimer = setTimeout(() => upstream.abort(), 30_000);
    const onClientGone = () => upstream.abort();
    req.signal.addEventListener("abort", onClientGone, { once: true });
    let streamRes: Response;
    try {
      streamRes = await fetch(streamUrl, {
        headers: plexHeaders,
        cache: "no-store",
        signal: upstream.signal,
      });
    } catch (e) {
      req.signal.removeEventListener("abort", onClientGone);
      throw e;
    } finally {
      clearTimeout(openTimer);
    }

    if (!streamRes.ok && streamRes.status !== 206) {
      const body = await streamRes.text().catch(() => "");
      console.error("[stream direct] fetch failed", ratingKey, streamRes.status, body.slice(0, 500));
      return NextResponse.json({ error: "stream_fetch_failed" }, { status: 502 });
    }

    const resHeaders: Record<string, string> = {
      "content-type": streamRes.headers.get("content-type") || "video/mp4",
      "cache-control": cacheTtl > 0 ? `private, max-age=${cacheTtl}` : "private, no-store",
      "access-control-allow-origin": corsOrigin(req),
      "access-control-allow-credentials": "true",
    };
    // Identité du fichier servi : le cache vidéo des apps Android en dépend.
    if (part.id) resHeaders["x-movviz-file-version"] = String(part.id);
    for (const h of ["content-length", "content-range", "accept-ranges"] as const) {
      const v = streamRes.headers.get(h);
      if (v) resHeaders[h] = v;
    }

    return new NextResponse(streamRes.body, {
      status: streamRes.status,
      statusText: streamRes.statusText,
      headers: resHeaders,
    });
  } catch (e) {
    console.error("[stream direct] error", ratingKey, e);
    return NextResponse.json({ error: "stream_error" }, { status: 500 });
  }
}
