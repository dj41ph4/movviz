import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-credits-detection-"));
process.env.MOVVIZ_CONFIG_DIR = tempDir;
process.env.MOVVIZ_DATA_DIR = tempDir;

const { creditsRunStart, frameStats, isCreditsFrame, scanTimes, scanCanStop, analyzeCredits, saveCreditsDetection, detectedCreditsStartMs, DETECTION_VERSION } =
  await import("../src/lib/playback/creditsDetection.ts");
const { completionBoundaryMs } = await import("../src/lib/playback/progressPolicy.ts");
const { openPlaybackSession, applyHeartbeat, stopPlayback, getPlaybackProgress, rejudgeAfterCreditsDetection } = await import("../src/lib/playback/progressStore.ts");
const { getWatchStatus } = await import("../src/lib/plex/watchStore.ts");

const MIN = 60_000;
const W = 256, H = 144;
function frame(fill: number, text = 0): Uint8Array {
  const f = new Uint8Array(W * H).fill(fill);
  for (let i = 0; i < text; i++) f[(H / 2) * W + 20 + i] = 255; // a line of white text
  return f;
}
const credits = { blackShare: 0.97, medianLuma: 4 };
const scene = { blackShare: 0.05, medianLuma: 60 };
const darkScene = { blackShare: 0.5, medianLuma: 16 };
/** Samples every 10 s, `kind(t)` gives each frame. */
function samples(durationSec: number, kind: (t: number) => { blackShare: number; medianLuma: number }) {
  return scanTimes(durationSec).map((tSec) => ({ tSec, ...kind(tSec) }));
}

test("une image noire avec du texte blanc est un générique, une scène non", () => {
  assert.equal(isCreditsFrame(frameStats(frame(5, 40), W, H)), true);
  assert.equal(isCreditsFrame(frameStats(frame(0), W, H)), true);
  assert.equal(isCreditsFrame(frameStats(frame(90), W, H)), false);
  // Bandes noires (cinémascope) : mesurées hors de la bande centrale.
  const letterbox = frame(90);
  letterbox.fill(0, 0, W * 14);
  letterbox.fill(0, W * (H - 14));
  assert.equal(isCreditsFrame(frameStats(letterbox, W, H)), false);
});

/** Vraies mesures de Clayface (vignettes de la prod, 2026-12-08) : [s, part de noir, médiane].
 *  Générique de 6 125 s à 6 475 s (défilé dense à partir de 6 255 s), carton à 6 495 s. */
const CLAYFACE: [number, number, number][] = [[5505,0.51,16],[5515,0.18,36],[5525,0.18,32],[5535,0.13,35],[5545,0.02,37],[5555,0.01,40],[5565,0.02,41],[5575,0.01,42],[5585,0.01,52],[5595,0.04,46],[5605,0.07,42],[5615,0.14,21],[5625,0.39,22],[5635,0.28,29],[5645,0.00,37],[5655,0.00,88],[5665,0.00,37],[5675,0.04,43],[5685,0.03,31],[5695,0.00,42],[5705,0.14,38],[5715,0.14,35],[5725,0.48,18],[5735,0.11,27],[5745,0.00,54],[5755,0.00,51],[5765,0.00,55],[5775,0.00,43],[5785,0.00,43],[5795,0.15,40],[5805,0.00,44],[5815,0.00,49],[5825,0.00,36],[5835,0.00,32],[5845,0.00,95],[5855,0.00,75],[5865,0.00,72],[5875,0.00,87],[5885,0.00,58],[5895,0.00,79],[5905,0.00,73],[5915,0.00,65],[5925,0.00,77],[5935,0.00,85],[5945,0.00,88],[5955,0.00,82],[5965,0.00,80],[5975,0.00,63],[5985,0.06,44],[5995,0.08,30],[6005,0.19,29],[6015,0.14,25],[6025,0.09,29],[6035,0.00,64],[6045,0.10,35],[6055,0.00,52],[6065,0.00,38],[6075,0.00,51],[6085,0.07,37],[6095,0.12,32],[6105,0.00,44],[6115,0.18,32],[6125,1.00,4],[6135,0.98,4],[6145,0.97,4],[6155,0.98,4],[6165,1.00,4],[6175,1.00,4],[6185,0.98,4],[6195,0.98,4],[6205,0.93,4],[6215,0.96,4],[6225,0.97,4],[6235,0.99,4],[6245,0.97,4],[6255,0.86,4],[6265,0.88,4],[6275,0.83,4],[6285,0.82,4],[6295,0.81,4],[6305,0.82,4],[6315,0.77,4],[6325,0.77,4],[6335,0.83,4],[6345,0.80,4],[6355,0.79,4],[6365,0.79,4],[6375,0.84,4],[6385,0.83,4],[6395,0.85,4],[6405,0.77,4],[6415,0.66,5],[6425,0.97,4],[6435,0.79,4],[6445,0.94,4],[6455,0.94,4],[6465,0.90,4],[6475,1.00,4],[6485,0.42,20],[6495,0.00,109],[6505,0.00,73],[6515,0.73,4],[6525,0.89,4]];

test("Clayface réel : générique trouvé à 6 125 s, aucune scène sombre du film prise pour du générique", () => {
  const all = CLAYFACE.map(([tSec, blackShare, medianLuma]) => ({ tSec, blackShare, medianLuma }));
  assert.equal(creditsRunStart(all, 6534.688), 6125);
  for (const s of all.filter((x) => x.tSec < 6125)) assert.equal(isCreditsFrame(s), false, `${s.tSec} s`);
  // Balayage à rebours comme en prod : il s'arrête juste avant le générique avec la même réponse.
  const seen: typeof all = [];
  for (const s of [...all].reverse()) { seen.push(s); if (scanCanStop(seen, s.tSec, 6534.688)) break; }
  assert.equal(creditsRunStart(seen, 6534.688), 6125);
  assert.ok(seen.length < 50, `${seen.length} images analysées`);
});

/** Chair de poule S1E6 (vignettes de la prod) : épisode très sombre (médiane 7-14 pendant des
 *  minutes), générique noir à partir de 2 329 s selon TheIntroDB. */
const CHAIR_DE_POULE: [number, number, number][] = [[1825,0.04,64],[1835,0.55,14],[1845,0.78,10],[1855,0.19,22],[1865,0.72,12],[1875,0.80,9],[1885,0.79,11],[1895,0.56,14],[1905,0.57,14],[1915,0.55,14],[1925,0.48,16],[1935,0.07,29],[1945,0.58,14],[1955,0.54,14],[1965,0.72,11],[1975,0.71,13],[1985,0.39,18],[1995,0.57,13],[2005,0.62,14],[2015,0.53,15],[2025,0.37,19],[2035,0.47,16],[2045,0.69,13],[2055,0.41,18],[2065,0.70,11],[2075,0.99,7],[2085,0.83,7],[2095,0.67,9],[2105,0.77,12],[2115,0.67,13],[2125,0.66,12],[2135,0.64,14],[2145,0.88,8],[2155,0.79,11],[2165,0.28,29],[2175,0.79,10],[2185,0.71,12],[2195,0.59,14],[2205,0.73,12],[2215,0.69,12],[2225,0.63,12],[2235,0.83,10],[2245,0.59,14],[2255,0.69,11],[2265,0.62,14],[2275,0.68,11],[2285,0.65,13],[2295,0.73,12],[2305,0.68,14],[2315,0.85,10],[2325,0.60,14],[2335,0.90,2],[2345,0.95,2],[2355,0.95,2],[2365,0.97,2],[2375,0.97,2],[2385,0.96,2],[2395,0.85,2],[2405,0.93,2],[2415,0.40,17]];

test("épisode très sombre : aucun plan du film pris pour le générique, début juste après 2 329 s", () => {
  const all = CHAIR_DE_POULE.map(([tSec, blackShare, medianLuma]) => ({ tSec, blackShare, medianLuma }));
  assert.equal(creditsRunStart(all, 2420.384), 2335);
  for (const x of all.filter((y) => y.tSec < 2329)) assert.equal(isCreditsFrame(x), false, `${x.tSec} s`);
});

/** Vignettes de la prod (2026-12-09). The Gentlemen : défilé à côté d'une vidéo incrustée
 *  (seulement 56-63 % de noir). Jurassic : défilé serré coupé 30 s par un carton plus chargé. */
const GENTLEMEN: [number, number, number][] = [[6365,0.06,64],[6375,0.15,35],[6385,0.00,56],[6395,0.19,44],[6405,0.03,79],[6415,0.04,86],[6425,0.10,72],[6435,0.03,63],[6445,0.01,78],[6455,0.17,71],[6465,0.16,62],[6475,0.09,41],[6485,0.04,52],[6495,0.17,28],[6505,0.06,54],[6515,0.99,2],[6525,0.98,2],[6535,0.99,2],[6545,0.85,2],[6555,0.83,2],[6565,0.87,2],[6575,0.82,2],[6585,0.61,4],[6595,0.59,4],[6605,0.60,3],[6615,0.60,3],[6625,0.61,3],[6635,0.58,5],[6645,0.63,3],[6655,0.63,2],[6665,0.60,4],[6675,0.56,6],[6685,0.80,2],[6695,0.83,2],[6705,0.80,2],[6715,0.77,2],[6725,0.79,2],[6735,0.80,2],[6745,0.79,2],[6755,0.80,2],[6765,0.72,2],[6775,0.67,3],[6785,0.81,2],[6795,0.87,2]];
const JURASSIC: [number, number, number][] = [[7305,0.46,16],[7315,0.34,18],[7325,0.01,77],[7335,0.18,61],[7345,0.11,35],[7355,0.14,30],[7365,0.25,32],[7375,0.01,30],[7385,0.25,25],[7395,0.24,27],[7405,0.09,29],[7415,0.04,46],[7425,0.19,25],[7435,0.05,72],[7445,0.10,32],[7455,0.94,2],[7465,0.95,2],[7475,0.98,1],[7485,0.97,2],[7495,1.00,2],[7505,1.00,2],[7515,0.94,2],[7525,1.00,2],[7535,0.97,2],[7545,0.96,2],[7555,0.97,2],[7565,0.97,1],[7575,0.97,2],[7585,0.97,2],[7595,0.78,2],[7605,0.78,2],[7615,0.78,2],[7625,0.79,2],[7635,0.81,2],[7645,0.84,2],[7655,0.74,2],[7665,0.82,2],[7675,0.72,2],[7685,0.82,1],[7695,0.82,1],[7705,0.82,1],[7715,0.81,1],[7725,0.80,2],[7735,0.85,1],[7745,0.82,1],[7755,0.86,2],[7765,0.80,2],[7775,0.78,2],[7785,0.77,2],[7795,0.75,2],[7805,0.74,2],[7815,0.83,1],[7825,0.78,1],[7835,0.79,2],[7845,0.78,1],[7855,0.81,1],[7865,0.84,1],[7875,0.83,1],[7885,0.87,1],[7895,0.79,2],[7905,0.36,36],[7915,0.51,13],[7925,0.83,2],[7935,0.81,1],[7945,0.77,1],[7955,0.81,2],[7965,0.84,1],[7975,0.81,1],[7985,0.91,1],[7995,0.91,1],[8005,0.89,2],[8015,0.94,2]];
const asSamples = (rows: [number, number, number][]) => rows.map(([tSec, blackShare, medianLuma]) => ({ tSec, blackShare, medianLuma }));

test("défilé à côté d'une vidéo incrustée : pris dès le fond noir (The Gentlemen)", () => {
  assert.equal(creditsRunStart(asSamples(GENTLEMEN), 6804.352), 6515);
});

test("défilé coupé par un carton : les deux blocs forment un seul générique (Jurassic)", () => {
  assert.equal(creditsRunStart(asSamples(JURASSIC), 8020.032), 7455);
  const seen: ReturnType<typeof asSamples> = [];
  for (const x of asSamples(JURASSIC).reverse()) { seen.push(x); if (scanCanStop(seen, x.tSec, 8020.032)) break; }
  assert.equal(creditsRunStart(seen, 8020.032), 7455);
});

test("des coupes au noir isolées du film ne forment jamais un générique", () => {
  const d = 6000;
  assert.equal(creditsRunStart(samples(d, (t) => (Math.round(t) % 30 === 5 ? credits : scene)), d), null);
});

test("film : le générique de fin est trouvé à son début", () => {
  const d = 6535; // Clayface : 108 min 55 s
  assert.equal(creditsRunStart(samples(d, (t) => (t >= 6000 ? credits : scene)), d), scanTimes(d).filter((t) => t >= 6000).at(-1));
});

test("une scène post-générique en fin de fichier n'empêche pas la détection", () => {
  const d = 7200;
  const start = creditsRunStart(samples(d, (t) => (t >= 6600 && t < 7080 ? credits : scene)), d);
  assert.ok(start != null && start >= 6600 && start < 6610);
});

test("un fondu au noir ou un logo final ne sont pas un générique", () => {
  const d = 6000;
  assert.equal(creditsRunStart(samples(d, (t) => (t >= 5960 ? credits : scene)), d), null);
  assert.equal(creditsRunStart(samples(d, () => scene), d), null);
});

test("une scène sombre (film d'horreur) n'allonge pas le générique", () => {
  const d = 6000;
  const start = creditsRunStart(samples(d, (t) => (t >= 5500 ? credits : t >= 5300 ? darkScene : scene)), d);
  assert.ok(start != null && start >= 5500 && start < 5510);
});

test("le balayage à rebours s'arrête dès que le début du générique est passé", () => {
  const d = 6535;
  const seen: { tSec: number; blackShare: number; medianLuma: number }[] = [];
  let stoppedAt: number | null = null;
  for (const t of scanTimes(d)) {
    seen.push({ tSec: t, ...(t >= 6000 ? credits : scene) });
    if (scanCanStop(seen, t, d)) { stoppedAt = t; break; }
  }
  assert.ok(stoppedAt != null && stoppedAt > 5900, `arrêt à ${stoppedAt}`);
  // Sans générique : arrêt peu après la zone de tolérance, pas au bout de la fenêtre.
  const none: typeof seen = [];
  let stop2: number | null = null;
  for (const t of scanTimes(d)) {
    none.push({ tSec: t, ...scene });
    if (scanCanStop(none, t, d)) { stop2 = t; break; }
  }
  assert.ok(stop2 != null && stop2 > d - 400, `arrêt à ${stop2}`);
});

test("analyse d'un fichier : début affiné à 2 s près", async () => {
  const d = 6535;
  const truth = 6003;
  const start = await analyzeCredits("x.mkv", d, { grab: async (t) => (t >= truth ? frame(4, 30) : frame(80)) });
  assert.ok(start != null && start >= truth && start <= truth + 2, `début ${start}`);
  assert.equal(await analyzeCredits("x.mkv", d, { grab: async () => null }), undefined);
});

test("le seuil « vu » suit le générique détecté, jamais au-delà du quart final", () => {
  const d = 6535 * 1000;
  assert.deepEqual(completionBoundaryMs(d, [], "movie", null, 6_000_000), { boundaryMs: 6_000_000, source: "detected" });
  // Un repère du fichier (Plex, TheIntroDB) reste prioritaire.
  assert.equal(completionBoundaryMs(d, [{ type: "credits", startMs: 6_100_000, endMs: d }], "movie", null, 6_000_000).source, "plex_credits");
  // Trop tôt pour être un générique, ou plus court que la marge de base : ignoré.
  assert.equal(completionBoundaryMs(d, [], "movie", null, 3_000_000).source, "fallback");
  assert.equal(completionBoundaryMs(d, [], "movie", null, d - 30_000).source, "fallback");
});

test("un résultat ne vaut que pour la même durée", () => {
  saveCreditsDetection(["mv_a"], { version: DETECTION_VERSION, creditsStartMs: 6_000_000, durationMs: 6_535_000, filePath: "/f.mkv", fileSize: 1, analyzedAt: 1 });
  assert.equal(detectedCreditsStartMs(6_535_000, "mv_a"), 6_000_000);
  assert.equal(detectedCreditsStartMs(5_400_000, "mv_a"), null);
  assert.equal(detectedCreditsStartMs(6_535_000, "autre"), null);
});

test("Clayface : quitter au générique d'un film sans repère = vu, y compris après coup", () => {
  const durationMs = 6_535_000;
  const { session } = openPlaybackSession("u-clay", { ratingKey: "1831803", mediaType: "movie", durationMs, tmdbId: 1400940, title: "Clayface" });
  let now = Date.now(), seq = 0;
  for (let pos = 10_000; pos <= 6_010_000; pos += 10_000) {
    now += 10_000;
    applyHeartbeat(session.id, { sequence: ++seq, positionMs: pos, isPlaying: true, nowMs: now });
  }
  stopPlayback(session.id, 6_010_000);
  // Avant détection : 90 s avant la fin → non vu (le bug signalé).
  assert.equal(getPlaybackProgress("u-clay", "1831803")!.watched, false);
  // La détection termine (générique à 100 min) : la lecture arrêtée dedans devient vue.
  saveCreditsDetection(["1831803"], { version: DETECTION_VERSION, creditsStartMs: 6_000_000, durationMs, filePath: "/clayface.mkv", fileSize: 1, analyzedAt: 1 });
  assert.equal(rejudgeAfterCreditsDetection(["1831803"]), 1);
  const p = getPlaybackProgress("u-clay", "1831803")!;
  assert.equal(p.watched, true);
  assert.equal(p.boundarySource, "detected");
  assert.equal(getWatchStatus("u-clay")?.movies.includes(1400940), true);
});

test("détection connue à l'ouverture : arrêt au générique = vu immédiatement", () => {
  const durationMs = 6_535_000;
  saveCreditsDetection(["mv_b"], { version: DETECTION_VERSION, creditsStartMs: 6_000_000, durationMs, filePath: "/b.mkv", fileSize: 1, analyzedAt: 1 });
  const { session, progress } = openPlaybackSession("u-b", { ratingKey: "rk-b", mediaId: "mv_b", mediaType: "movie", durationMs, tmdbId: 42, title: "B" });
  assert.equal(progress.completionBoundaryMs, 6_000_000);
  let now = Date.now(), seq = 0;
  for (let pos = 10_000; pos <= 5_990_000; pos += 10_000) {
    now += 10_000;
    applyHeartbeat(session.id, { sequence: ++seq, positionMs: pos, isPlaying: true, nowMs: now });
  }
  assert.equal(getPlaybackProgress("u-b", "rk-b", "mv_b")!.watched, false);
  stopPlayback(session.id, 6_005_000);
  assert.equal(getPlaybackProgress("u-b", "rk-b", "mv_b")!.watched, true);
});

test("arrêt avant le générique détecté : reste en cours", () => {
  const durationMs = 6_535_000;
  saveCreditsDetection(["mv_c"], { version: DETECTION_VERSION, creditsStartMs: 6_000_000, durationMs, filePath: "/c.mkv", fileSize: 1, analyzedAt: 1 });
  const { session } = openPlaybackSession("u-c", { ratingKey: "rk-c", mediaId: "mv_c", mediaType: "movie", durationMs, tmdbId: 43, title: "C" });
  let now = Date.now(), seq = 0;
  for (let pos = 10_000; pos <= 5_700_000; pos += 10_000) {
    now += 10_000;
    applyHeartbeat(session.id, { sequence: ++seq, positionMs: pos, isPlaying: true, nowMs: now });
  }
  stopPlayback(session.id, 5_700_000);
  const p = getPlaybackProgress("u-c", "rk-c", "mv_c")!;
  assert.equal(p.watched, false);
  assert.equal(p.resumeOffsetMs, 5_700_000);
  assert.equal(rejudgeAfterCreditsDetection(["mv_c"]), 0);
});
