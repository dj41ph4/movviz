import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { readJsonCached, writeJsonCached } from "@/lib/fsJsonCache";
import { resolveFfmpegBinary } from "@/lib/playback/engine/mediaRuntime";

/**
 * End-credits detection on the media file itself, for the titles that no
 * source describes (no Plex credits marker, nothing on TheIntroDB — every
 * recent film). Without it the completion boundary falls back to « 90 s
 * before the end », while a film's crawl lasts 5 to 15 minutes: quitting at
 * the credits left the film « not watched ».
 *
 * How: one small grey frame every SAMPLE_STEP_SEC over the last part of the
 * runtime (one seek + one decoded frame each, the same cost as the scrub
 * sprites), then the start of the trailing run of « credits frames »: a
 * near-black picture (scrolling text on black). Refined to REFINE_STEP_SEC
 * around the transition. Nothing is decided client-side: the result only
 * moves the server's completion boundary, for every player at once.
 */

const CONFIG_DIR = process.env.MOVVIZ_CONFIG_DIR ?? process.env.MOVVIZ_DATA_DIR ?? path.join(process.cwd(), ".movviz-data");
const FILE = path.join(CONFIG_DIR, "credits-detection.json");

/** Bumped when the analysis changes: older results are redone once. */
export const DETECTION_VERSION = 4;
export const SAMPLE_STEP_SEC = 10;
export const REFINE_STEP_SEC = 2;
/** Scanned zone: the last quarter of the runtime, at least 6 min, at most 30 min. */
const SCAN_RATIO = 0.25;
const SCAN_MIN_SEC = 6 * 60;
const SCAN_MAX_SEC = 30 * 60;
/** The run must reach the end: a post-credits scene of up to 4 min is tolerated after it. */
const TAIL_TOLERANCE_SEC = 240;
/** Two credits frames further apart than this end the run: a crawl is continuous, one
 *  missed sample is tolerated, isolated dark shots of the film never chain up. */
const MAX_GAP_SEC = 2 * SAMPLE_STEP_SEC;
/** Shorter than this is a fade to black, not a crawl. */
const MIN_CREDITS_SEC = 60;
/** Two credits blocks of at least MERGE_MIN_BLOCK_SEC each, separated by
 *  less than MERGE_GAP_SEC (a busier title card, a short mid-credits shot),
 *  are one credits sequence. Isolated dark shots are never that long. */
const MERGE_GAP_SEC = 60;
const MERGE_MIN_BLOCK_SEC = 30;

/** Same resampling as the scrub sprites (bicubic, ~240 px wide), on which
 *  the thresholds below were measured: a coarser, averaging scale would
 *  smear a dense crawl into grey. */
const FRAME_W = 256;
const FRAME_H = 144;
/** A pixel counts as black background below this luma (0-255). */
const BLACK_LUMA = 16;
/** Credits sit on a truly black background: the median pixel is black.
 *  Measured on 30 titles of the library (2026-12-08/09): every credits frame
 *  has a median of 1 to 6, a dense crawl or a crawl beside a video inset
 *  included; a film scene can reach that only for an isolated frame (a cut
 *  to black), never continuously — a very dark episode (Chair de poule
 *  S1E6) stays at 7-14 for minutes. A median at most 6 already means at
 *  least half the picture is black. */
const MAX_MEDIAN_LUMA = 6;

export interface FrameSample { tSec: number; blackShare: number; medianLuma: number }

/** Statistics of a grey frame, measured on the central band only: letterbox bars stay out. */
export function frameStats(gray: Uint8Array, width: number, height: number): { blackShare: number; medianLuma: number } {
  const y0 = Math.floor(height * 0.2), y1 = Math.ceil(height * 0.8);
  const x0 = Math.floor(width * 0.1), x1 = Math.ceil(width * 0.9);
  const histogram = new Uint32Array(256);
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) { histogram[gray[y * width + x]]++; n++; }
  }
  if (n === 0) return { blackShare: 0, medianLuma: 255 };
  let black = 0;
  for (let v = 0; v < BLACK_LUMA; v++) black += histogram[v];
  let seen = 0, median = 0;
  for (let v = 0; v < 256; v++) { seen += histogram[v]; if (seen * 2 >= n) { median = v; break; } }
  return { blackShare: black / n, medianLuma: median };
}

export function isCreditsFrame(s: Pick<FrameSample, "blackShare" | "medianLuma">): boolean {
  return s.medianLuma <= MAX_MEDIAN_LUMA;
}

/**
 * Start (s) of the trailing credits sequence in time-ordered samples, or null.
 * Credits frames form blocks (consecutive frames at most MAX_GAP_SEC apart).
 * The sequence is the last block reaching within TAIL_TOLERANCE_SEC of the
 * end — a short black tail after an end card is skipped — extended backwards
 * over the blocks it can be merged with; it must last MIN_CREDITS_SEC.
 */
export function creditsRunStart(samples: readonly FrameSample[], durationSec: number): number | null {
  const credits = samples.filter((s) => Number.isFinite(s.tSec) && isCreditsFrame(s)).sort((a, b) => a.tSec - b.tSec);
  const blocks: { start: number; end: number }[] = [];
  for (const c of credits) {
    const last = blocks.at(-1);
    if (last && c.tSec - last.end <= MAX_GAP_SEC) last.end = c.tSec;
    else blocks.push({ start: c.tSec, end: c.tSec });
  }
  if (blocks.length === 0) return null;
  let j = blocks.length - 1;
  if (blocks[j].end < durationSec - TAIL_TOLERANCE_SEC) return null;
  const length = (b: { start: number; end: number }) => b.end - b.start;
  const mergeable = (later: { start: number; end: number }, earlier: { start: number; end: number }) =>
    later.start - earlier.end <= MERGE_GAP_SEC && length(later) >= MERGE_MIN_BLOCK_SEC && length(earlier) >= MERGE_MIN_BLOCK_SEC;
  // A short black tail (end logo, after a card or a stinger): the sequence is the block before it.
  while (length(blocks[j]) < MIN_CREDITS_SEC && !(j > 0 && mergeable(blocks[j], blocks[j - 1]))) {
    if (j === 0) return null;
    j--;
    if (blocks[j].end < durationSec - TAIL_TOLERANCE_SEC - MIN_CREDITS_SEC) return null;
  }
  const sequence = { ...blocks[j] };
  while (j > 0 && mergeable(sequence, blocks[j - 1])) { j--; sequence.start = blocks[j].start; }
  return length(sequence) >= MIN_CREDITS_SEC ? sequence.start : null;
}

/** Sample times over the scanned zone, from the end backwards. */
export function scanTimes(durationSec: number): number[] {
  const window = Math.min(SCAN_MAX_SEC, Math.max(SCAN_MIN_SEC, durationSec * SCAN_RATIO));
  const from = Math.max(0, durationSec - window);
  const out: number[] = [];
  for (let t = durationSec - SAMPLE_STEP_SEC / 2; t >= from; t -= SAMPLE_STEP_SEC) out.push(Math.round(t * 10) / 10);
  return out;
}

/**
 * Backward scan: nothing earlier can change the answer once the position is
 * further than MERGE_GAP_SEC before the sequence found so far, or once it is too
 * far from the end for any run to still qualify.
 */
export function scanCanStop(samples: readonly FrameSample[], atSec: number, durationSec: number): boolean {
  const start = creditsRunStart(samples, durationSec);
  if (start != null) return start - atSec > MERGE_GAP_SEC;
  return atSec < durationSec - TAIL_TOLERANCE_SEC - MIN_CREDITS_SEC - MERGE_GAP_SEC;
}

// ─── Store ──────────────────────────────────────────────────────────────────

export interface CreditsDetectionRecord {
  version: number;
  /** Credits start (ms), or null: analysed, nothing found. */
  creditsStartMs: number | null;
  durationMs: number;
  filePath: string;
  fileSize: number;
  analyzedAt: number;
}
interface CreditsDetectionStore { byKey: Record<string, CreditsDetectionRecord> }

const g = globalThis as typeof globalThis & {
  __movvizCreditsDetection?: CreditsDetectionStore;
  __movvizCreditsQueue?: { pending: Map<string, CreditsJob>; running: boolean };
};

function store(): CreditsDetectionStore {
  if (!g.__movvizCreditsDetection) {
    const raw = readJsonCached<Partial<CreditsDetectionStore>>(FILE, {});
    g.__movvizCreditsDetection = { byKey: raw && typeof raw.byKey === "object" && raw.byKey ? raw.byKey : {} };
  }
  return g.__movvizCreditsDetection;
}
function persist() { writeJsonCached(FILE, store()); }

export function getCreditsDetection(...keys: (string | null | undefined)[]): CreditsDetectionRecord | null {
  for (const key of keys) {
    const rec = key ? store().byKey[key] : undefined;
    if (rec && rec.version === DETECTION_VERSION) return rec;
  }
  return null;
}

/** Detected credits start for a media, when it was analysed for this runtime (±2 %). */
export function detectedCreditsStartMs(durationMs: number, ...keys: (string | null | undefined)[]): number | null {
  const rec = getCreditsDetection(...keys);
  if (!rec || rec.creditsStartMs == null || !(durationMs > 0)) return null;
  if (Math.abs(rec.durationMs - durationMs) > Math.max(5_000, durationMs * 0.02)) return null;
  return rec.creditsStartMs;
}

export function saveCreditsDetection(keys: readonly string[], rec: CreditsDetectionRecord): void {
  for (const key of new Set(keys)) if (key) store().byKey[key] = rec;
  persist();
}

// ─── Analysis of a file ─────────────────────────────────────────────────────

function grabFrame(ffmpeg: string, filePath: string, atSec: number, timeoutMs = 25_000): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    const want = FRAME_W * FRAME_H;
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    const child = spawn(ffmpeg, [
      "-hide_banner", "-loglevel", "error", "-threads", "1",
      "-ss", atSec.toFixed(2), "-noaccurate_seek", "-i", filePath,
      "-an", "-sn", "-dn", "-frames:v", "1",
      "-vf", `scale=${FRAME_W}:${FRAME_H},format=gray`,
      "-f", "rawvideo", "pipe:1",
    ], { stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
    try { if (child.pid) os.setPriority(child.pid, 19); } catch { /* sans importance */ }
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (d: Buffer) => { if (size < want) { chunks.push(d); size += d.length; } });
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const buf = Buffer.concat(chunks);
      resolve(ok && buf.length >= want ? new Uint8Array(buf.subarray(0, want)) : null);
    };
    child.on("error", () => done(false));
    child.on("close", (code) => done(code === 0));
  });
}

export interface AnalyzeOptions {
  /** Waits between frames; returns false to give up (shutdown). */
  pace?: () => Promise<boolean>;
  grab?: (atSec: number) => Promise<Uint8Array | null>;
}

/** Credits start (s) of a file, null when none is found, undefined when the file could not be read. */
export async function analyzeCredits(filePath: string, durationSec: number, opts: AnalyzeOptions = {}): Promise<number | null | undefined> {
  const ffmpeg = resolveFfmpegBinary();
  const grab = opts.grab ?? ((at: number) => grabFrame(ffmpeg, filePath, at));
  const sample = async (t: number): Promise<FrameSample | null> => {
    const frame = await grab(t);
    if (!frame) return null;
    return { tSec: t, ...frameStats(frame, FRAME_W, FRAME_H) };
  };
  const samples: FrameSample[] = [];
  let failed = 0;
  const times = scanTimes(durationSec);
  let attempted = 0;
  for (const t of times) {
    if (opts.pace && !(await opts.pace())) return undefined;
    const s = await sample(t);
    attempted++;
    if (s) samples.push(s); else failed++;
    if (attempted >= 8 && failed > attempted / 4) return undefined;
    if (scanCanStop(samples, t, durationSec)) break;
  }
  if (attempted === 0 || failed > attempted / 4) return undefined;
  const coarse = creditsRunStart(samples, durationSec);
  if (coarse == null) return null;
  // Refine: the transition lies between the previous sample and this one.
  let start = coarse;
  for (let t = coarse - REFINE_STEP_SEC; t > coarse - SAMPLE_STEP_SEC; t -= REFINE_STEP_SEC) {
    if (opts.pace && !(await opts.pace())) break;
    const s = await sample(t);
    if (!s || !isCreditsFrame(s)) break;
    start = t;
  }
  return start;
}

// ─── Background queue ───────────────────────────────────────────────────────

interface CreditsJob { keys: string[]; filePath: string; durationMs: number; onDone: (startMs: number | null) => void }

function queue() { return (g.__movvizCreditsQueue ??= { pending: new Map(), running: false }); }

function sleep(ms: number) { return new Promise<void>((r) => { const t = setTimeout(r, ms); t.unref?.(); }); }

/**
 * Between two frames: playback first. During a video transcode (the heaviest
 * load) the analysis waits; during any other playback it slows down, like
 * the scrub sprites. A wait never gives up: the analysis resumes after.
 */
async function defaultPace(): Promise<boolean> {
  const { shouldYieldToPlayback } = await import("./scrubSprites");
  const { hasActivePlayback } = await import("@/lib/priority/userActivity");
  while (shouldYieldToPlayback()) await sleep(15_000);
  await sleep(hasActivePlayback() ? 400 : 50);
  return true;
}

/**
 * Queue the analysis of a media file (once per file and runtime). The job
 * runs in the background, one at a time; `onDone` receives the credits start.
 */
export async function scheduleCreditsDetection(job: CreditsJob): Promise<boolean> {
  if (!job.filePath || !(job.durationMs > 0) || job.durationMs < 10 * 60_000) return false;
  const q = queue();
  if (q.pending.has(job.filePath)) return true;
  let size = -1;
  try { size = (await fsp.stat(job.filePath)).size; } catch { return false; }
  const existing = getCreditsDetection(...job.keys);
  if (existing && existing.filePath === job.filePath && existing.fileSize === size && Math.abs(existing.durationMs - job.durationMs) <= Math.max(5_000, job.durationMs * 0.02)) {
    if (!job.keys.every((k) => store().byKey[k] === existing)) saveCreditsDetection(job.keys, existing);
    return false;
  }
  if (q.pending.has(job.filePath)) return true;
  q.pending.set(job.filePath, job);
  void drain();
  return true;
}

async function drain(): Promise<void> {
  const q = queue();
  if (q.running) return;
  q.running = true;
  try {
    for (const [filePath, job] of q.pending) {
      const started = Date.now();
      let result: number | null | undefined;
      try {
        await fsp.access(filePath);
        result = await analyzeCredits(filePath, job.durationMs / 1000, { pace: defaultPace });
      } catch { result = undefined; }
      q.pending.delete(filePath);
      if (result === undefined) {
        console.log(`[credits] analyse impossible : ${path.basename(filePath)}`);
        continue;
      }
      let size = 0;
      try { size = (await fsp.stat(filePath)).size; } catch { /* fichier parti */ }
      const startMs = result == null ? null : Math.round(result * 1000);
      saveCreditsDetection(job.keys, { version: DETECTION_VERSION, creditsStartMs: startMs, durationMs: job.durationMs, filePath, fileSize: size, analyzedAt: Date.now() });
      console.log(`[credits] ${path.basename(filePath)} : ${startMs == null ? "aucun générique détecté" : `générique à ${Math.round(startMs / 1000)} s sur ${Math.round(job.durationMs / 1000)} s`} (${Math.round((Date.now() - started) / 1000)} s d'analyse)`);
      try { job.onDone(startMs); } catch (e) { console.error("[credits] re-jugement :", e); }
    }
  } finally {
    q.running = false;
    if (q.pending.size > 0) void drain();
  }
}
