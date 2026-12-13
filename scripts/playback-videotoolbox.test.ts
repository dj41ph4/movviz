import assert from "node:assert/strict";
import { test } from "node:test";
import { decidePlayback } from "../src/lib/playback/engine/decidePlayback.ts";
import type { MediaDescriptor } from "../src/lib/playback/engine/mediaDescriptor.ts";
import type { ClientPlaybackProfile } from "../src/lib/playback/engine/clientProfile.ts";
import type { ServerPlaybackCapabilities } from "../src/lib/playback/engine/serverCapabilities.ts";
import { videoToolboxBitrate, videoToolboxRateControlArgs, videoToolboxScaleHeight } from "../src/lib/playback/engine/videotoolbox.ts";

const MAC: ServerPlaybackCapabilities = {
  ffmpegAvailable: true,
  videoDecoders: [], videoEncoders: ["libx264", "libx265", "h264_videotoolbox", "hevc_videotoolbox"],
  audioDecoders: [], audioEncoders: ["aac"],
  hardwareAcceleration: { videotoolbox: true, videotoolboxSurface: true },
};

function media(video: Partial<MediaDescriptor["video"]> = {}): MediaDescriptor {
  return {
    mediaId: "m1", source: { type: "local" }, container: "matroska,webm",
    video: { index: 0, codec: "mpeg2video", width: 1920, height: 1080, fps: 24, bitDepth: 8, ...video },
    audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    subtitleTracks: [],
  };
}
const client = (o: Partial<ClientPlaybackProfile> = {}): ClientPlaybackProfile => ({
  clientType: "desktop-web", deviceId: "d1", appVersion: "1.0",
  protocols: { progressive: true, hls: true, dash: true, mse: true }, containers: ["mp4"],
  videoCapabilities: [{ codec: "h264", hdr: ["sdr"] }], audioCapabilities: [{ codec: "aac", decode: true }],
  subtitleCapabilities: [{ codec: "subrip", nativeRender: true }], ...o,
});

test("Mac : l'encodeur de la puce Apple remplace libx264, sans preset", () => {
  const plan = decidePlayback({ media: media(), client: client(), server: MAC });
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.videoEncoderImpl, "h264_videotoolbox");
  assert.equal(plan.encoderPreset, undefined);
});

test("Mac : source 8 bits sans filtre CPU ⇒ images gardées sur la puce de bout en bout", () => {
  const plan = decidePlayback({ media: media(), client: client(), server: MAC });
  assert.equal(plan.hwDecode, "videotoolbox_surface");
});

test("Mac : source 10 bits ⇒ décodage matériel mais pas de chemin GPU complet (h264_videotoolbox refuse le 10 bits)", () => {
  const plan = decidePlayback({ media: media({ codec: "hevc", bitDepth: 10 }), client: client(), server: MAC });
  assert.equal(plan.hwDecode, "videotoolbox");
});

test("Mac : sonde GPU échouée ⇒ décodage matériel seul", () => {
  const server = { ...MAC, hardwareAcceleration: { videotoolbox: true, videotoolboxSurface: false } };
  assert.equal(decidePlayback({ media: media(), client: client(), server }).hwDecode, "videotoolbox");
});

test("Mac : HDR à convertir en SDR ⇒ conversion CPU plafonnée à 1080p, le reste sur la puce", () => {
  const plan = decidePlayback({
    media: media({ codec: "hevc", width: 3840, height: 2160, bitDepth: 10, hdr: { type: "hdr10" } }),
    client: client({ videoCapabilities: [{ codec: "hevc", hdr: ["sdr"] }, { codec: "h264", hdr: ["sdr"] }] }),
    server: MAC, performance: { toneMapRealtimeFactor: 4 },
  });
  assert.equal(plan.toneMap, true);
  assert.match(plan.videoEncoderImpl ?? "", /_videotoolbox$/);
  assert.equal(plan.targetVideoWidth, 1920);
  assert.equal(plan.hwDecode, "videotoolbox");
});

test("Hors Mac : NVENC garde la priorité et aucun décodage VideoToolbox n'est demandé", () => {
  const server = { ...MAC, videoEncoders: ["libx264", "h264_nvenc"], hardwareAcceleration: { nvenc: true } };
  const plan = decidePlayback({ media: media(), client: client(), server });
  assert.equal(plan.videoEncoderImpl, "h264_nvenc");
  assert.equal(plan.hwDecode, undefined);
});

test("VideoToolbox est piloté par débit, jamais par -crf ni -preset", () => {
  const args = videoToolboxRateControlArgs("h264_videotoolbox", 1920);
  assert.deepEqual(args.slice(0, 2), ["-b:v", "8M"]);
  assert.ok(!args.includes("-crf") && !args.includes("-preset"));
  assert.ok(args.includes("-profile:v"));
  assert.equal(videoToolboxBitrate("h264_videotoolbox", 3840), "20M");
  assert.equal(videoToolboxBitrate("hevc_videotoolbox", 3840), "14M");
  assert.equal(videoToolboxBitrate("h264_videotoolbox", 1280), "4M");
  assert.ok(!videoToolboxRateControlArgs("hevc_videotoolbox", 1920).includes("-profile:v"));
});

test("scale_vt : hauteur calculée et paire (pas de -2 sur ce filtre)", () => {
  assert.equal(videoToolboxScaleHeight(1920, 3840, 2160), 1080);
  assert.equal(videoToolboxScaleHeight(1280, 1920, 800), 534);
});
