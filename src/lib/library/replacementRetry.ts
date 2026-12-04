import path from "node:path";
import { readJsonCached, writeJsonCached } from "@/lib/fsJsonCache";

export interface ReplacementFailure {
  reason: "fileInUse" | "nameOccupied" | "incomplete" | "unavailable";
  attempts: number;
  retryAt: number | null;
  discarded: boolean;
  /** Message exact du dernier refus, pour diagnostiquer sans accès aux journaux. */
  detail?: string;
}
const FILE = path.join(process.env.MOVVIZ_CONFIG_DIR ?? process.env.MOVVIZ_DATA_DIR ?? path.join(process.cwd(), ".movviz-data"), "replacement-retries.json");
/** Délai avant chaque nouvelle tentative : 10 min, 1 h puis 3 h pour la dernière, ce qui
 *  laisse largement à une lecture en cours le temps de se terminer avant d'abandonner. */
export const RETRY_DELAYS_MS = [10 * 60_000, 60 * 60_000, 3 * 60 * 60_000] as const;
const delayAfter = (attempts: number) => RETRY_DELAYS_MS[Math.min(RETRY_DELAYS_MS.length, Math.max(1, attempts)) - 1];
/** Un refus de remplacement (fichier incomplet, nom occupé, ancien introuvable…), par opposition à un bug. */
export function isReplacementError(error: unknown): boolean {
  return error instanceof Error && /^Remplacement (refusé|interrompu)/.test(error.message);
}

/** Cet import a déjà échoué au moins une fois : ses nouvelles tentatives restent dans le budget. */
export function hasReplacementRecord(infoHash: string): boolean {
  return !!readJsonCached<Record<string, ReplacementFailure>>(FILE, {})[infoHash];
}

export class ReplacementRefused extends Error {
  constructor(public failure: ReplacementFailure) { super("replacement_refused"); }
}
/** Called under the movie lock: one initial attempt plus three retries (10 min, 1 h, 3 h). */
export async function runReplacementAttempt<T>(infoHash: string, attempt: () => Promise<T>, discard: () => Promise<void>): Promise<T> {
  const records = readJsonCached<Record<string, ReplacementFailure>>(FILE, {});
  const previous = records[infoHash];
  if (previous?.discarded || (previous?.retryAt && Date.now() < previous.retryAt)) throw new ReplacementRefused(previous);
  try {
    // After the retry budget is exhausted, only retry cleanup; never another replacement.
    if ((previous?.attempts ?? 0) >= 4) {
      await discard();
      const finished = { ...previous!, discarded: true, retryAt: null };
      writeJsonCached(FILE, { ...readJsonCached<Record<string, ReplacementFailure>>(FILE, {}), [infoHash]: finished });
      throw new ReplacementRefused(finished);
    }
    const result = await attempt();
    if (previous) {
      const fresh = { ...readJsonCached<Record<string, ReplacementFailure>>(FILE, {}) };
      delete fresh[infoHash];
      writeJsonCached(FILE, fresh);
    }
    return result;
  } catch (error) {
    if (error instanceof ReplacementRefused) throw error;
    const code = (error as NodeJS.ErrnoException).code;
    const message = (error as Error).message ?? "";
    const failure: ReplacementFailure = {
      reason: ["EACCES", "EPERM", "EBUSY"].includes(code ?? "") ? "fileInUse" : message.includes("occupé") ? "nameOccupied" : message.includes("incomplet") ? "incomplete" : "unavailable",
      attempts: Math.min(4, (previous?.attempts ?? 0) + 1),
      retryAt: Date.now() + delayAfter((previous?.attempts ?? 0) + 1),
      discarded: false,
      detail: message.slice(0, 300),
    };
    console.warn(`[import] remplacement refusé (${infoHash.slice(0, 8)}, tentative ${failure.attempts}/4) : ${message}`);
    if (failure.attempts >= 4) {
      failure.retryAt = null;
      try { await discard(); failure.discarded = true; }
      catch { failure.retryAt = Date.now() + RETRY_DELAYS_MS[0]; }
    }
    writeJsonCached(FILE, { ...readJsonCached<Record<string, ReplacementFailure>>(FILE, {}), [infoHash]: failure });
    throw new ReplacementRefused(failure);
  }
}
