import fsp from "node:fs/promises";
import { loadMovies, updateMovies } from "./store";
import type { LibraryMovie } from "./types";
import { recordSearchLog } from "@/lib/diagnostic/searchLog";
import { yieldToEventLoop } from "@/lib/priority/userActivity";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Margin between the last disk write and the recorded arrival before a date is treated as wrong. */
const WRITE_MARGIN_MS = 60 * 60 * 1000;

/**
 * Arrival date a movie file should have, or null when the recorded one is
 * right. A file the disk last wrote well before its recorded arrival was
 * re-dated by a resync (Plex re-creating the item), not re-downloaded: its
 * real arrival is when the title entered the library, or the disk write if
 * that came later. Any file written after the title was added keeps its
 * date — a genuine download or replacement.
 */
export function repairedArrival(movie: Pick<LibraryMovie, "addedAt" | "file">, mtimeMs: number): number | null {
  const recorded = movie.file?.addedAt ?? 0;
  if (!(recorded > 0) || !(movie.addedAt > 0) || !(mtimeMs > 0)) return null;
  if (recorded - movie.addedAt < DAY_MS) return null;
  if (mtimeMs > recorded - WRITE_MARGIN_MS) return null;
  const real = Math.max(movie.addedAt, mtimeMs);
  return real < recorded ? real : null;
}

/** Give back their real arrival date to movie files a resync moved to « Ajouts récents ». */
export async function repairRedatedArrivals(): Promise<number> {
  const candidates = loadMovies().filter((m) =>
    m.status === "available" && m.file && m.file.addedAt - m.addedAt >= DAY_MS);
  const patches = new Map<string, Partial<LibraryMovie>>();
  const fixed: string[] = [];
  for (const movie of candidates) {
    await yieldToEventLoop();
    const p = movie.file!.diskPath ?? movie.file!.path;
    const st = await fsp.stat(p).catch(() => null);
    if (!st) continue;
    const real = repairedArrival(movie, st.mtimeMs);
    if (real == null) continue;
    patches.set(movie.id, { file: { ...movie.file!, addedAt: real } });
    fixed.push(`${movie.title} → ${new Date(real).toISOString().slice(0, 10)}`);
  }
  if (patches.size > 0) {
    updateMovies(patches);
    recordSearchLog("info", "library.arrival_repair", `${patches.size} date(s) d'ajout rétablie(s) : ${fixed.slice(0, 20).join(", ")}${fixed.length > 20 ? "…" : ""}`);
  }
  return patches.size;
}
