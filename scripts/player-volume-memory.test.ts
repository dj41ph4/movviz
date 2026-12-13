import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVolumeMemory, readVolumeMemory, writeVolumeMemory, VOLUME_STORAGE_KEY } from "../src/lib/player/volumeMemory.ts";

function withStorage(run: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  try {
    run(store);
  } finally {
    g.localStorage = previous;
  }
}

test("le volume choisi est relu à l'épisode suivant", () => {
  withStorage(() => {
    writeVolumeMemory({ volume: 0.35, muted: false });
    assert.deepEqual(readVolumeMemory(), { volume: 0.35, muted: false });
  });
});

test("la coupure du son est gardée avec son niveau", () => {
  withStorage(() => {
    writeVolumeMemory({ volume: 0.6, muted: true });
    assert.deepEqual(readVolumeMemory(), { volume: 0.6, muted: true });
  });
});

test("rien d'enregistré ou valeur illisible : volume du navigateur", () => {
  withStorage((store) => {
    assert.equal(readVolumeMemory(), null);
    store.set(VOLUME_STORAGE_KEY, "{pas du json");
    assert.equal(readVolumeMemory(), null);
  });
  assert.equal(parseVolumeMemory('{"volume":"fort"}'), null);
});

test("une valeur hors bornes est ramenée entre 0 et 1", () => {
  assert.deepEqual(parseVolumeMemory('{"volume":3}'), { volume: 1, muted: false });
  assert.deepEqual(parseVolumeMemory('{"volume":-1,"muted":true}'), { volume: 0, muted: true });
});

test("sans stockage disponible, aucune erreur", () => {
  const g = globalThis as unknown as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = undefined;
  try {
    assert.equal(readVolumeMemory(), null);
    assert.doesNotThrow(() => writeVolumeMemory({ volume: 0.5, muted: false }));
  } finally {
    g.localStorage = previous;
  }
});
