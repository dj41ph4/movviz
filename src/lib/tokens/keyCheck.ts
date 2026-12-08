import { createHash } from "node:crypto";
import { keyAllows, normalizeUsages, type KeyUsage } from "./scopes";
import type { ApiToken } from "./types";

/**
 * Pure verdict on a bearer key for one request, shared by the proxy (which
 * reads tokens.json itself, read-only) and requireUser (which goes through
 * the cached store). Never touches the disk.
 */

export const hashKey = (token: string) => createHash("sha256").update(token).digest("hex");

export function bearerFrom(header: string | null | undefined): string | null {
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export type KeyVerdict =
  | { ok: true; record: ApiToken; usages: KeyUsage[] }
  | { ok: false; status: 401; error: "unauthorized" }
  | { ok: false; status: 403; error: "key_scope" };

export function judgeKey(
  all: readonly ApiToken[],
  token: string | null,
  method: string,
  pathname: string,
  now = Date.now(),
): KeyVerdict {
  if (!token) return { ok: false, status: 401, error: "unauthorized" };
  const h = hashKey(token);
  const record = all.find((t) => t.tokenHash === h);
  if (!record) return { ok: false, status: 401, error: "unauthorized" };
  if (typeof record.expiresAt === "number" && record.expiresAt <= now) return { ok: false, status: 401, error: "unauthorized" };
  const usages = normalizeUsages(record.usages);
  if (!keyAllows(usages, method, pathname)) return { ok: false, status: 403, error: "key_scope" };
  return { ok: true, record, usages };
}
