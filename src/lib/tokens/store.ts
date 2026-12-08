import fs from "node:fs";
import { readJsonCached, writeJsonCached } from "@/lib/fsJsonCache";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { ApiToken } from "./types";
import { LEGACY_KEY_USAGES, normalizeUsages, type KeyUsage } from "./scopes";
import { bearerFrom, hashKey, judgeKey, type KeyVerdict } from "./keyCheck";

const CONFIG_DIR =
  process.env.MOVVIZ_CONFIG_DIR ??
  process.env.MOVVIZ_DATA_DIR ??
  path.join(process.cwd(), ".movviz-data");
const FILE = path.join(CONFIG_DIR, "tokens.json");

function readJson<T>(file: string, fallback: T): T {
  return readJsonCached(file, fallback);
}
function writeJson(file: string, data: unknown) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  writeJsonCached(file, data);
}

const withDefaults = (t: ApiToken): ApiToken => ({ ...t, usages: normalizeUsages(t.usages), expiresAt: t.expiresAt ?? null });

export function loadTokens(userId: string): ApiToken[] {
  return readJson<ApiToken[]>(FILE, []).filter((t) => t.userId === userId).map(withDefaults);
}

export function getTokenById(id: string): ApiToken | null {
  const t = readJson<ApiToken[]>(FILE, []).find((x) => x.id === id);
  return t ? withDefaults(t) : null;
}

/** Returns the plaintext token once — it is never stored or shown again. */
export function createToken(
  userId: string,
  name: string,
  usages: KeyUsage[] = [...LEGACY_KEY_USAGES],
  expiresAt: number | null = null,
): { token: string; record: ApiToken } {
  const token = `mvz_${randomBytes(24).toString("hex")}`;
  const record: ApiToken = {
    id: `tk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    userId,
    name,
    tokenHash: hashKey(token),
    createdAt: Date.now(),
    lastUsedAt: null,
    usages,
    expiresAt,
  };
  const all = readJson<ApiToken[]>(FILE, []);
  all.push(record);
  writeJson(FILE, all);
  return { token, record };
}

export function revokeToken(userId: string, id: string) {
  const all = readJson<ApiToken[]>(FILE, []);
  writeJson(FILE, all.filter((t) => !(t.id === id && t.userId === userId)));
}

/** lastUsedAt is informative: rewriting tokens.json on every call of a polling
 *  script would be a write storm, so it is refreshed at most once a minute. */
const LAST_USED_RESOLUTION_MS = 60_000;

/** Verdict for one keyed request — expiry and usage included (see keyCheck.ts). */
export function checkKey(authorization: string | null, method: string, pathname: string): KeyVerdict {
  const all = readJson<ApiToken[]>(FILE, []);
  const verdict = judgeKey(all, bearerFrom(authorization), method, pathname);
  if (verdict.ok) {
    const now = Date.now();
    if (!verdict.record.lastUsedAt || now - verdict.record.lastUsedAt >= LAST_USED_RESOLUTION_MS) {
      verdict.record.lastUsedAt = now;
      writeJson(FILE, all);
    }
  }
  return verdict;
}
