/**
 * Apple VideoToolbox (Apple Silicon Macs) — the one hardware family whose
 * encoders take neither a CRF/CQP quality knob nor an x264 preset: they are
 * driven by a target bitrate (what Jellyfin does too, deliberately without
 * -maxrate/-bufsize, which slow VideoToolbox down). -qmin/-qmax -1 leave the
 * quantizer range to the encoder; -prio_speed 1 favours real-time speed.
 */
export function isVideoToolboxEncoder(impl: string | undefined): boolean {
  return !!impl && impl.endsWith("_videotoolbox");
}

/** Bitrate for an H.264 output of this width; HEVC needs ~30 % less for the same picture. */
export function videoToolboxBitrate(impl: string, outputWidth: number | undefined): string {
  const w = outputWidth ?? 1920;
  const mbit = w >= 3200 ? 20 : w >= 2400 ? 12 : w >= 1700 ? 8 : w >= 1100 ? 4 : 2;
  const scaled = impl.startsWith("hevc") ? Math.round(mbit * 0.7 * 10) / 10 : mbit;
  return `${scaled}M`;
}

export function videoToolboxRateControlArgs(impl: string, outputWidth: number | undefined): string[] {
  const args = ["-b:v", videoToolboxBitrate(impl, outputWidth), "-qmin", "-1", "-qmax", "-1", "-prio_speed", "1"];
  if (impl.startsWith("h264")) args.push("-profile:v", "high");
  return args;
}

/**
 * Output height for scale_vt, which (unlike the software `scale` filter) has
 * no "-2 = keep aspect" shorthand: computed from the source, rounded to even.
 */
export function videoToolboxScaleHeight(targetWidth: number, sourceWidth: number, sourceHeight: number): number {
  return Math.max(2, Math.round((targetWidth * sourceHeight) / sourceWidth / 2) * 2);
}
