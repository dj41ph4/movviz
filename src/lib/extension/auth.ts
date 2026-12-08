import type { NextRequest } from "next/server";
import { checkKey } from "@/lib/tokens/store";
import { getUserById } from "@/lib/auth/store";
import type { User } from "@/lib/auth/types";

/**
 * Authentification de l'extension navigateur : jeton personnel uniquement
 * (en-tête Bearer), jamais de cookie de session. La clé doit porter l'usage
 * « extension » (les clés créées avant les usages l'ont d'office) et ne pas
 * être expirée — voir docs/API_CONTRAT.md § 4.1.
 */
export function requireExtensionUser(req: NextRequest): User | null {
  const verdict = checkKey(req.headers.get("authorization"), req.method, req.nextUrl.pathname);
  if (!verdict.ok) return null;
  const user = getUserById(verdict.record.userId);
  if (!user || user.status === "pending") return null;
  return user;
}
