export function webvttSidecarArgs(stream: string, seekSec: number, outputPath: string): string[] {
  const args = ["-map", stream, "-c:s", "webvtt", "-flush_packets", "1"];
  // Input seeking resets timestamps for both outputs. Only the WebVTT output
  // needs the original timeline: the client applies the current seek offset.
  if (seekSec > 0) args.push("-output_ts_offset", String(seekSec));
  return [...args, "-f", "webvtt", outputPath];
}
