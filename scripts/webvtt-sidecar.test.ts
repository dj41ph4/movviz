import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { resolveFfmpegBinary } from "../src/lib/playback/engine/mediaRuntime.ts";
import { webvttSidecarArgs } from "../src/lib/playback/ffmpeg/webvttSidecar.ts";

test("FFmpeg WebVTT sidecars keep source timestamps after an input seek", (t) => {
  const ffmpeg = resolveFfmpegBinary();
  if (spawnSync(ffmpeg, ["-version"]).error) return t.skip("FFmpeg unavailable");
  const folder = mkdtempSync(path.join(os.tmpdir(), "movviz-vtt-sidecar-"));
  const subtitle = path.join(folder, "input.srt");
  const input = path.join(folder, "input.mkv");
  const videoOutput = path.join(folder, "output.mp4");
  const output = path.join(folder, "output.vtt");
  t.after(() => {
    for (const file of [subtitle, input, videoOutput, output]) rmSync(file, { force: true });
    rmdirSync(folder);
  });

  const run = (args: string[]) => {
    const result = spawnSync(ffmpeg, ["-v", "error", "-nostdin", "-y", ...args], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
  };
  writeFileSync(subtitle, "1\n00:00:06,000 --> 00:00:07,500\nSubtitles after seeking\n\n");
  run(["-f", "lavfi", "-i", "color=size=64x64:rate=24:duration=8", "-i", subtitle, "-c:v", "mpeg4", "-c:s", "copy", input]);

  for (const seek of [0, 4]) {
    const seekArgs = seek ? ["-ss", String(seek)] : [];
    run([...seekArgs, "-i", input, "-map", "0:v:0", "-c:v", "copy", videoOutput, ...webvttSidecarArgs("0:1", seek, output)]);
    assert.match(readFileSync(output, "utf8"), /00:06\.000 --> 00:07\.500\r?\nSubtitles after seeking/);
  }
});
