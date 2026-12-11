import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireUser } from "@/lib/auth/guard";
import {
  isBetaPlayerEnabled,
  setBetaPlayerEnabled,
  getStreamCacheTtl,
  setStreamCacheTtl,
  isDeepBufferEnabled,
  setDeepBufferEnabled,
  isHdrDvToSdrEnabled,
  setHdrDvToSdrEnabled,
  getPlaybackEngine,
  isPlaybackDebugEnabled,
  setPlaybackDebugEnabled,
} from "@/lib/settings/betaPlayer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!requireUser(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({
    enabled: isBetaPlayerEnabled(),
    streamCacheTtl: getStreamCacheTtl(),
    deepBufferEnabled: isDeepBufferEnabled(),
    hdrDvToSdrEnabled: isHdrDvToSdrEnabled(),
    playbackEngine: getPlaybackEngine(),
    debug: isPlaybackDebugEnabled(),
  });
}

export async function PUT(req: NextRequest) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  if (typeof body.enabled === "boolean") setBetaPlayerEnabled(body.enabled);
  if (typeof body.streamCacheTtl === "number") setStreamCacheTtl(body.streamCacheTtl);
  if (typeof body.deepBufferEnabled === "boolean") setDeepBufferEnabled(body.deepBufferEnabled);
  if (typeof body.hdrDvToSdrEnabled === "boolean") setHdrDvToSdrEnabled(body.hdrDvToSdrEnabled);
  if (typeof body.debug === "boolean") setPlaybackDebugEnabled(body.debug);
  return NextResponse.json({
    enabled: isBetaPlayerEnabled(),
    streamCacheTtl: getStreamCacheTtl(),
    deepBufferEnabled: isDeepBufferEnabled(),
    hdrDvToSdrEnabled: isHdrDvToSdrEnabled(),
    playbackEngine: getPlaybackEngine(),
    debug: isPlaybackDebugEnabled(),
  });
}
