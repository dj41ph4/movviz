import { NextRequest, NextResponse } from "next/server";
import { requireUser, requestKey } from "@/lib/auth/guard";
import { normalizeUsages } from "@/lib/tokens/scopes";

export const dynamic = "force-dynamic";

/** Qui suis-je — premier appel d'un script ou d'une IA (docs/API_CONTRAT.md § 2). */
export async function GET(req: NextRequest) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = requestKey(req);
  return NextResponse.json({
    user: { id: user.id, name: user.username, role: user.role },
    key: key
      ? { id: key.id, name: key.name, usages: normalizeUsages(key.usages), expiresAt: key.expiresAt ?? null }
      : null,
  });
}
