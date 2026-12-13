import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { repairedArrival } from "../src/lib/library/arrivalRepair.ts";
import { fileUnchangedSince } from "../src/lib/plex/librarySync.ts";

const DAY = 24 * 60 * 60 * 1000;
const july = Date.parse("2026-07-18T21:31:00Z");
const today = Date.parse("2026-12-13T17:06:00Z");

test("Spirale : fichier écrit avant l'ajout du titre, redaté par Plex, revient à la date d'ajout", () => {
  const movie = { addedAt: july, file: { addedAt: today } as never };
  assert.equal(repairedArrival(movie, july - 30 * DAY), july);
});

test("fichier copié après l'ajout du titre : la date d'écriture fait foi", () => {
  const movie = { addedAt: july, file: { addedAt: today } as never };
  const written = july + 80 * DAY;
  assert.equal(repairedArrival(movie, written), written);
});

test("Klaus : vrai téléchargement (écrit au moment de l'import), date gardée", () => {
  const added = Date.parse("2026-12-09T14:36:00Z");
  const imported = Date.parse("2026-12-13T03:09:00Z");
  const movie = { addedAt: added, file: { addedAt: imported } as never };
  assert.equal(repairedArrival(movie, imported - 5 * 60 * 1000), null);
});

test("fichier arrivé le jour de l'ajout : rien à réparer", () => {
  const movie = { addedAt: today - 60_000, file: { addedAt: today } as never };
  assert.equal(repairedArrival(movie, july), null);
});

test("synchro Plex : un fichier non réécrit depuis sa date connue garde cette date", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-arrival-"));
  const file = path.join(dir, "film.mkv");
  fs.writeFileSync(file, "x");
  const mtime = fs.statSync(file).mtimeMs;
  assert.equal(fileUnchangedSince(file, mtime + 1000), true);
  assert.equal(fileUnchangedSince(file, mtime - DAY), false);
  assert.equal(fileUnchangedSince(path.join(dir, "absent.mkv"), mtime + 1000), false);
  fs.rmSync(dir, { recursive: true, force: true });
});
