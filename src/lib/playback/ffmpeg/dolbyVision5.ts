import { existsSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Dolby Vision profil 5 : l'image est codée en IPT-PQ-c2, que ffmpeg seul rend
 * verte et violette (sa conversion exige une puce graphique). On lui donne une
 * table 3D IPT → BT.709 SDR, appliquée après la réduction en 720p donc peu
 * coûteuse. Les réglages dynamiques propres à chaque scène sont ignorés : les
 * couleurs sont proches de l'original, pas exactes.
 */
const SIZE = 33;
/** Luminance (cd/m²) rendue comme du blanc SDR, et pic après lequel tout est blanc. */
const REFERENCE_WHITE = 203;
const PEAK = 1000;

function pqToNits(v: number): number {
  const p = Math.pow(Math.max(v, 0), 1 / 78.84375);
  return 10000 * Math.pow(Math.max(p - 0.8359375, 0) / (18.8515625 - 18.6875 * p), 1 / 0.1593017578125);
}

/** I dans 0..1, P et T dans 0..1 centrés sur 0,5 ; sortie R'G'B' BT.709 dans 0..1. */
export function ipt5ToBt709(i: number, p: number, t: number): [number, number, number] {
  const cp = p - 0.5, ct = t - 0.5;
  const l0 = pqToNits(Math.min(1, i + 0.0975689 * cp + 0.205226 * ct));
  const m0 = pqToNits(Math.min(1, i - 0.1138765 * cp + 0.133217 * ct));
  const s0 = pqToNits(Math.min(1, i + 0.0326151 * cp - 0.676887 * ct));
  // Diaphonie « c2 » de 2 % entre les trois canaux, à défaire.
  const sum = 0.02 * (l0 + m0 + s0), k = 1 / (1 - 0.06);
  const l = (l0 - sum) * k, m = (m0 - sum) * k, s = (s0 - sum) * k;
  const r20 = 3.06441879 * l - 2.16597676 * m + 0.10155818 * s;
  const g20 = -0.65612108 * l + 1.78554118 * m - 0.12943749 * s;
  const b20 = 0.01736321 * l - 0.04725154 * m + 1.03004253 * s;
  const rgb = [
    1.660491 * r20 - 0.587641 * g20 - 0.07285 * b20,
    -0.12455 * r20 + 1.1329 * g20 - 0.008349 * b20,
    -0.018151 * r20 - 0.100579 * g20 + 1.11873 * b20,
  ].map((v) => Math.max(v, 0) / REFERENCE_WHITE);
  // Reinhard étendu sur le canal le plus fort : les teintes sont conservées.
  const max = Math.max(...rgb, 1e-6), white = PEAK / REFERENCE_WHITE;
  const gain = (1 + max / (white * white)) / (1 + max);
  return rgb.map((v) => Math.min(1, Math.pow(Math.min(1, v * gain), 1 / 2.4))) as [number, number, number];
}

/** Table au format .cube. ffmpeg y entre par R=T, G=I, B=P (plans Y, U, V relus comme G, B, R). */
export function dolbyVision5Cube(): string {
  const lines = [`LUT_3D_SIZE ${SIZE}`];
  const n = SIZE - 1;
  for (let p = 0; p <= n; p++) for (let i = 0; i <= n; i++) for (let t = 0; t <= n; t++) {
    lines.push(ipt5ToBt709(i / n, p / n, t / n).map((v) => v.toFixed(5)).join(" "));
  }
  return lines.join("\n") + "\n";
}

let written: string | null = null;

function cubePath(): string {
  if (written && existsSync(written)) return written;
  const file = path.join(os.tmpdir(), "movviz-dv5-v1.cube");
  const tmp = `${file}.${process.pid}`;
  writeFileSync(tmp, dolbyVision5Cube(), "utf8");
  renameSync(tmp, file);
  return (written = file);
}

/** Filtres à la place de la simple réduction ; `width` = largeur maximale. */
export function dolbyVision5Filter(width: number, file = cubePath()): string {
  const escaped = file.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "'\\\\\\''");
  const bt709 = "color_primaries=bt709:color_trc=bt709:colorspace=bt709";
  return [
    // L'espace IPT n'est pas connu du redimensionneur : étiquette neutre, valeurs intactes.
    `setparams=${bt709}:range=pc`,
    `scale=min(${width}\\,iw):-2:flags=fast_bilinear:in_range=pc:out_range=pc`,
    "format=yuv444p10le",
    "mergeplanes=map1p=1:map2p=2:format=gbrp10le",
    `lut3d=file='${escaped}'`,
    "scale=out_color_matrix=bt709:out_range=tv",
    "format=yuv420p",
    `setparams=${bt709}:range=tv`,
  ].join(",");
}
