import type { NextRequest } from "next/server";
import { getCurrentUser } from "./session";
import { getUserById } from "./store";
import { checkKey } from "@/lib/tokens/store";
import type { ApiToken } from "@/lib/tokens/types";
import type { User } from "./types";
import { isUserInteraction, markUserActivity } from "@/lib/priority/userActivity";
import { factoryResetActive } from "@/lib/system/resetBarrier";

/**
 * Session cookie first (browser), falling back to a personal API token
 * (external scripts). A "pending" account (self-registered, not yet
 * approved by an admin) resolves to null here — it has a valid session for
 * /api/auth/me to show the "waiting for approval" screen, but nothing else.
 */
export function requireUser(req: NextRequest): User | null {
  if (factoryResetActive()) return null;
  // Point de marquage d'activité utilisateur : TOUTES les routes API
  // authentifiées passent par ce garde (les pages chargent ensuite des
  // fetchs /api/*). requireAdmin délègue à requireUser, donc un seul appel
  // couvre les deux. Marqué UNIQUEMENT pour une requête réellement
  // authentifiée (session ou token valide) — un robot qui martèle des
  // routes non authentifiées ne doit pas maintenir l'utilisateur « actif ».
  // Le callback d'import du moteur utilise x-movviz-token, pas ce garde —
  // aucun faux positif d'activité côté machine.
  // isUserInteraction() écarte les pollers frontend (statut moteur 500 ms,
  // /api/jobs 2 s, /api/perf 5 s…) : sans ce filtre, la simple ouverture
  // d'une page maintiendrait l'utilisateur « actif » en permanence et
  // l'arrière-plan ne reprendrait jamais.
  const sessionUser = getCurrentUser(req);
  if (sessionUser) {
    if (sessionUser.status === "pending") return null;
    if (isUserInteraction(req.nextUrl.pathname, req.method, req.nextUrl.search, sessionUser.id)) markUserActivity(sessionUser, req.nextUrl.pathname);
    return sessionUser;
  }

  // Clé API personnelle : vérifiée ICI aussi (et pas seulement dans le proxy),
  // car un cookie bien formé mais périmé passe le proxy sans que la clé y soit
  // examinée. Usage, expiration et route : docs/API_CONTRAT.md.
  // Pas de marquage d'activité : un script qui interroge l'API ne doit pas
  // retarder les tâches de fond (contrat § 2).
  const authorization = req.headers.get("authorization");
  if (!authorization) return null;
  const verdict = checkKey(authorization, req.method, req.nextUrl.pathname);
  if (!verdict.ok) return null;
  const tokenUser = getUserById(verdict.record.userId);
  if (!tokenUser || tokenUser.status === "pending") return null;
  keyedRequests.set(req, verdict.record);
  return tokenUser;
}

/** Requests authenticated by a personal key (not a session), with their key. */
const keyedRequests = new WeakMap<NextRequest, ApiToken>();

/** The key that authenticated this request, or null for a session (call after requireUser). */
export function requestKey(req: NextRequest): ApiToken | null {
  return keyedRequests.get(req) ?? null;
}

export function requireAdmin(req: NextRequest): User | null {
  const u = requireUser(req);
  return u && u.role === "admin" ? u : null;
}
