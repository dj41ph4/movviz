import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import fs from "node:fs";
import path from "node:path";
import { bearerFrom, judgeKey } from "@/lib/tokens/keyCheck";
import type { ApiToken } from "@/lib/tokens/types";

/**
 * tokens.json read directly, READ-ONLY: the proxy is a separate bundle, and
 * writing through its own copy of the store cache could overwrite a key the
 * app just revoked. Only reached by requests carrying a Bearer key and no
 * session; re-read when the file's mtime/size changes.
 */
let keysMemo: { mtimeMs: number; size: number; keys: ApiToken[] } | null = null;
function readKeysForProxy(): ApiToken[] {
  const dir = process.env.MOVVIZ_CONFIG_DIR ?? process.env.MOVVIZ_DATA_DIR ?? path.join(process.cwd(), ".movviz-data");
  const file = path.join(dir, "tokens.json");
  try {
    const st = fs.statSync(file);
    if (keysMemo && keysMemo.mtimeMs === st.mtimeMs && keysMemo.size === st.size) return keysMemo.keys;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    const keys = Array.isArray(parsed) ? (parsed as ApiToken[]) : [];
    keysMemo = { mtimeMs: st.mtimeMs, size: st.size, keys };
    return keys;
  } catch {
    return [];
  }
}

const HEX64 = /^[0-9a-f]{64}$/;

function isValidSessionCookie(value: string | undefined): boolean {
  if (!value) return false;
  // Signed format: 64 hex chars + "." + 64 hex chars
  const dot = value.indexOf(".");
  if (dot > 0) {
    return dot === 64 && value.length === 129 && HEX64.test(value.slice(0, dot)) && HEX64.test(value.slice(dot + 1));
  }
  // Legacy format: exactly 64 hex chars
  return value.length === 64 && HEX64.test(value);
}

const PUBLIC_API_PREFIXES = [
  "/api/tv/client", // Explicit device authentication inside this cookie-free bridge.
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/auth/plex/pin",
  "/api/auth/plex/tv-pin",
  "/api/auth/plex/poll",
  "/api/healthz",
  "/api/privacy", // Consentement : lu et posé avant la création du premier compte.
  "/api/library/import",
  "/api/library/imported-files", // Moteur : jeton x-movviz-token vérifié dans la route, lecture seule.
  "/api/library/reject-series-pack",
  "/api/activity/log",
  "/api/extension", // Extension navigateur : jeton Bearer vérifié dans la route, pas de cookie.
  "/api/connect/media", // Écrans réseau (Chromecast, DLNA) : jeton de 256 bits vérifié dans la route, un seul fichier.
];

function isPublicApi(pathname: string) {
  return PUBLIC_API_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isStaticAsset = pathname.startsWith("/_next") || /\.[a-z0-9]+$/i.test(pathname);
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith("/api")) {
    if (isStaticAsset || isPublicApi(pathname) || isValidSessionCookie(cookie)) return NextResponse.next();
    // Clé API personnelle (docs/API_CONTRAT.md) : vérifiée pour de bon ici —
    // empreinte, expiration, usage — et non sur la seule forme comme le
    // cookie, parce que certaines routes comptent encore sur ce filtre.
    // La route la revérifie ensuite via requireUser.
    const authorization = req.headers.get("authorization");
    if (authorization?.startsWith("Bearer ")) {
      const verdict = judgeKey(readKeysForProxy(), bearerFrom(authorization), req.method, pathname);
      if (verdict.ok) return NextResponse.next();
      return NextResponse.json({ error: verdict.error }, { status: verdict.status });
    }
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // /privacy et /help : pages publiques (liens de l'App Center UGREEN, de l'écran de connexion).
  if (isStaticAsset || pathname === "/login" || pathname === "/setup" || pathname === "/privacy" || pathname === "/help") return NextResponse.next();

  if (!isValidSessionCookie(cookie)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
