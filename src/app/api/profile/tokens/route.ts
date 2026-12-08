import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guard";
import { loadTokens, createToken } from "@/lib/tokens/store";
import { ADMIN_ONLY_USAGES, KEY_USAGES, LEGACY_KEY_USAGES, USAGE_EXPIRY, type KeyUsage } from "@/lib/tokens/scopes";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const MAX_EXPIRY_DAYS = 3650;

export async function GET(req: NextRequest) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const tokens = loadTokens(user.id).map(({ tokenHash: _tokenHash, ...rest }) => rest);
  return NextResponse.json({ tokens });
}

/**
 * Création d'une clé : session uniquement — une clé ne peut jamais en créer
 * une autre (le proxy et keyAllows refusent /api/profile/tokens à toute clé).
 * Body : { name, usages?, expiresInDays? (null = jamais) }. Sans `usages`,
 * l'ancien comportement : Extension + LifeHub.
 */
export async function POST(req: NextRequest) {
  const user = requireUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 80) || "Token";

  let usages: KeyUsage[] = [...LEGACY_KEY_USAGES];
  if (body.usages !== undefined) {
    if (!Array.isArray(body.usages) || body.usages.length === 0) return NextResponse.json({ error: "invalid_usages" }, { status: 400 });
    if (body.usages.some((u: unknown) => !(KEY_USAGES as readonly unknown[]).includes(u))) return NextResponse.json({ error: "invalid_usages" }, { status: 400 });
    usages = [...new Set(body.usages as KeyUsage[])];
  }
  if (user.role !== "admin" && usages.some((u) => ADMIN_ONLY_USAGES.includes(u))) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  let expiresAt: number | null = null;
  const rawDays = body.expiresInDays;
  if (rawDays !== undefined && rawDays !== null) {
    const days = Number(rawDays);
    if (!Number.isInteger(days) || days < 1 || days > MAX_EXPIRY_DAYS) return NextResponse.json({ error: "invalid_expiry" }, { status: 400 });
    expiresAt = Date.now() + days * DAY;
  } else if (rawDays === undefined) {
    // Expiration proposée par défaut pour les usages sensibles (Assistant IA : 30 j).
    const defaults = usages.map((u) => USAGE_EXPIRY[u]?.defaultDays).filter((d): d is number => typeof d === "number");
    if (defaults.length) expiresAt = Date.now() + Math.min(...defaults) * DAY;
  }
  if (expiresAt === null && usages.some((u) => USAGE_EXPIRY[u]?.required)) return NextResponse.json({ error: "expiry_required" }, { status: 400 });

  const { token, record } = createToken(user.id, name, usages, expiresAt);
  const { tokenHash: _tokenHash, ...rest } = record;
  return NextResponse.json({ token, record: rest }, { status: 201 });
}
