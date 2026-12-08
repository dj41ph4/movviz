import { NextRequest, NextResponse } from "next/server";
import { requireUser, requestKey } from "@/lib/auth/guard";
import { KEY_ROUTES, KEY_USAGES, normalizeUsages } from "@/lib/tokens/scopes";
import { en } from "@/i18n/locales/en";
import fs from "node:fs";
import path from "node:path";

function appVersion(): string {
  try {
    return (JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as { version?: string }).version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export const dynamic = "force-dynamic";

/**
 * OpenAPI 3.1 des routes ouvertes aux clés, générée depuis la même table que
 * le contrôle d'accès (docs/API_CONTRAT.md § 8). Appelée avec une clé : seules
 * les routes de ses usages. Appelée avec une session : toutes, chaque
 * opération portant ses usages dans `x-movviz-usages`.
 */
export async function GET(req: NextRequest) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = requestKey(req);
  const usages = key ? normalizeUsages(key.usages) : [...KEY_USAGES];
  const texts = en.profile.apiKeys;

  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of KEY_ROUTES) {
    if (!r.usages.some((u) => usages.includes(u))) continue;
    const oaPath = r.path.replace(/\[([^\]]+)\]/g, "{$1}");
    const params = [...r.path.matchAll(/\[([^\]]+)\]/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
    paths[oaPath] ??= {};
    paths[oaPath][r.method.toLowerCase()] = {
      operationId: r.id,
      summary: (texts.routes as Record<string, string>)[r.id] ?? r.id,
      tags: [texts.groups[r.group]],
      ...(params.length ? { parameters: params } : {}),
      "x-movviz-usages": r.usages,
      "x-movviz-account-right": r.right,
      responses: {
        "200": { description: "OK" },
        "401": { description: "Missing, invalid, expired or revoked key" },
        "403": { description: "key_scope: route not opened by the key's usage — or forbidden: the account lacks the right" },
      },
    };
  }

  const origin = req.nextUrl.origin;
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Movviz API",
      version: appVersion(),
      description: "Personal API keys (Profile › API tokens). Every other route is refused to keys. Contract: docs/API_CONTRAT.md.",
    },
    servers: [{ url: origin }],
    components: { securitySchemes: { movvizKey: { type: "http", scheme: "bearer", bearerFormat: "mvz_…" } } },
    security: [{ movvizKey: [] }],
    paths,
  });
}
