import type { ConfiguredIndexer } from "./types";
import { updateIndexer } from "./store";
import { testIndexer } from "./torznab";

/**
 * Torznab caps (what each indexer can search by: season, episode, ids…) are
 * refreshed every 6 h by `indexer-health-check`. A manual search reloads them
 * first when they are more than an hour old — never more often, so a series
 * of searches costs one caps call per indexer per hour at most.
 */
export const CAPS_MAX_AGE_MS = 60 * 60 * 1000;
/** A manual search never waits longer than this for the caps reload. */
const CAPS_WAIT_MS = 3_000;

const inFlight =
  ((globalThis as typeof globalThis & { __movvizCapsRefresh?: Map<string, Promise<void>> }).__movvizCapsRefresh ??= new Map());

export function capsAreStale(ix: Pick<ConfiguredIndexer, "lastTest">, now = Date.now()): boolean {
  const at = ix.lastTest?.at;
  return !at || now - at >= CAPS_MAX_AGE_MS;
}

/**
 * Test one indexer and store the result. A failed caps call keeps the last
 * known caps: one timeout must not turn an indexer's id/season search off
 * until the next successful check.
 */
export async function refreshIndexerCaps(ix: ConfiguredIndexer): Promise<void> {
  const result = await testIndexer(ix);
  updateIndexer(ix.id, {
    lastTest: { ok: result.ok, at: Date.now(), detail: result.detail },
    caps: result.caps ?? ix.caps ?? null,
  });
}

/**
 * Reload the caps of every indexer whose last check is over an hour old.
 * Waits at most 3 s; a reload still running after that finishes in the
 * background and serves the next search. Concurrent searches share it.
 */
export async function refreshStaleCaps(indexers: ConfiguredIndexer[], now = Date.now()): Promise<void> {
  const pending = indexers
    .filter((ix) => capsAreStale(ix, now))
    .map((ix) => {
      let p = inFlight.get(ix.id);
      if (!p) {
        p = refreshIndexerCaps(ix)
          .catch(() => undefined)
          .finally(() => inFlight.delete(ix.id));
        inFlight.set(ix.id, p);
      }
      return p;
    });
  if (pending.length === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all(pending),
    new Promise<void>((resolve) => { timer = setTimeout(resolve, CAPS_WAIT_MS); }),
  ]);
  if (timer) clearTimeout(timer);
}
