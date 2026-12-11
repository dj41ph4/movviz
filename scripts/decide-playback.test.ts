import assert from "node:assert/strict";
import { test } from "node:test";
import { detectDesktopClientProfile } from "../src/lib/playback/engine/clientProfile.detect.ts";
import { decidePlayback } from "../src/lib/playback/engine/decidePlayback.ts";
import type { MediaDescriptor } from "../src/lib/playback/engine/mediaDescriptor.ts";
import type { ClientPlaybackProfile } from "../src/lib/playback/engine/clientProfile.ts";
import type { ServerPlaybackCapabilities } from "../src/lib/playback/engine/serverCapabilities.ts";

const FFMPEG_OK: ServerPlaybackCapabilities = {
  ffmpegAvailable: true,
  videoDecoders: [], videoEncoders: ["libx264"], audioDecoders: [], audioEncoders: ["aac"],
  hardwareAcceleration: {},
};
const FFMPEG_DOWN: ServerPlaybackCapabilities = { ...FFMPEG_OK, ffmpegAvailable: false };

function media(overrides: Partial<MediaDescriptor> = {}): MediaDescriptor {
  return {
    mediaId: "m1",
    source: { type: "local" },
    container: "matroska,webm",
    video: { index: 0, codec: "hevc", profile: "Main 10", level: "153", width: 3840, height: 2160, fps: 24, bitDepth: 10 },
    audioTracks: [{ index: 1, codec: "dts", channels: 6, default: true, forced: false }],
    subtitleTracks: [],
    ...overrides,
  };
}

function client(overrides: Partial<ClientPlaybackProfile> = {}): ClientPlaybackProfile {
  return {
    clientType: "desktop-web",
    deviceId: "d1",
    appVersion: "1.0",
    protocols: { progressive: true, hls: true, dash: true, mse: true },
    containers: ["mp4"],
    videoCapabilities: [{ codec: "hevc", hdr: ["sdr", "hdr10", "dolby-vision"] }],
    audioCapabilities: [{ codec: "aac", decode: true }],
    subtitleCapabilities: [{ codec: "subrip", nativeRender: true }],
    ...overrides,
  };
}

// ── plan §60 — the textbook example ──
test("§60: MKV/HEVC/DTS source, MP4/HEVC/AAC client → DIRECT_STREAM, video COPY, audio AAC, container MP4", () => {
  const plan = decidePlayback({ media: media(), client: client(), server: FFMPEG_OK });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioCodec, "aac");
  assert.equal(plan.containerAction, "REMUX");
  assert.equal(plan.targetContainer, "mp4");
});

test("Apple mobile gets hvc1 from an HEVC MKV while desktop keeps its current output", () => {
  const input = { media: media(), server: FFMPEG_OK };
  const apple = decidePlayback({ ...input, client: client({ hevcSampleEntry: "hvc1" }) });
  const desktop = decidePlayback({ ...input, client: client() });
  assert.equal(apple.hevcSampleEntry, "hvc1");
  assert.equal(apple.mode, "DIRECT_STREAM");
  assert.equal(apple.videoAction, "COPY");
  assert.equal(desktop.hevcSampleEntry, undefined);
});

test("Apple mobile remuxes an hev1 MP4 and direct plays an already-tagged hvc1 MP4", () => {
  const input = media({ container: "mp4", audioTracks: [{ index: 1, codec: "aac", default: true }] });
  const decide = (codecTag: string, profile: ClientPlaybackProfile) => decidePlayback({
    media: { ...input, video: { ...input.video, codecTag } },
    client: profile,
    server: FFMPEG_OK,
  });
  const apple = client({ hevcSampleEntry: "hvc1" });
  const remux = decide("hev1", apple);
  assert.equal(remux.mode, "REMUX");
  assert.equal(remux.hevcSampleEntry, "hvc1");
  assert.equal(remux.videoAction, "COPY");
  assert.equal(decide("hvc1", apple).mode, "DIRECT_PLAY");
  assert.equal(decide("hev1", client()).mode, "DIRECT_PLAY");
});

test("Apple mobile uses H.264 if HEVC is unavailable and preserves Dolby Vision tagging on copy", () => {
  const h264Only = client({ hevcSampleEntry: "hvc1", videoCapabilities: [{ codec: "h264" }] });
  const transcode = decidePlayback({ media: media(), client: h264Only, server: FFMPEG_OK });
  assert.equal(transcode.mode, "TRANSCODE");
  assert.equal(transcode.targetVideoCodec, "h264");
  assert.equal(transcode.hevcSampleEntry, undefined);

  const dolbyVision = media();
  dolbyVision.video.hdr = { type: "dolby-vision", dolbyVisionProfile: 5 };
  dolbyVision.video.codecTag = "dvh1";
  const copy = decidePlayback({ media: dolbyVision, client: client({ hevcSampleEntry: "hvc1" }), server: FFMPEG_OK });
  assert.equal(copy.videoAction, "COPY");
  assert.equal(copy.hevcSampleEntry, undefined);
});

// ── real bug found live: a 5.1 source transcoded with no downmix played back missing dialogue on a real 2.0 setup ──
test("a 6-channel source transcoded for a client capped at 2 channels sets targetAudioChannels — no silent channel drop", () => {
  const plan = decidePlayback({
    media: media({ audioTracks: [{ index: 1, codec: "dts", channels: 6, default: true, forced: false }] }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioCodec, "aac");
  assert.equal(plan.targetAudioChannels, 2);
});

test("a 2-channel source transcoded for a client capped at 2 channels never sets targetAudioChannels — nothing to downmix", () => {
  const plan = decidePlayback({
    media: media({ audioTracks: [{ index: 1, codec: "dts", channels: 2, default: true, forced: false }] }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.audioAction, "TRANSCODE"); // still transcodes: DTS itself isn't decodable
  assert.equal(plan.targetAudioChannels, undefined);
});

test("a client with no declared maxChannels at all never forces a downmix (channel count assumed fine)", () => {
  const plan = decidePlayback({
    media: media({ audioTracks: [{ index: 1, codec: "dts", channels: 6, default: true, forced: false }] }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true }] }), // no maxChannels
    server: FFMPEG_OK,
  });
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioChannels, undefined);
});

test("a 6-channel AAC source (codec already decodable) still gets flagged incompatible and downmixed when it exceeds the client's channel cap", () => {
  const plan = decidePlayback({
    media: media({ audioTracks: [{ index: 1, codec: "aac", channels: 6, default: true, forced: false }] }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
  });
  assert.ok(plan.reasons.includes("AUDIO_CHANNELS_UNSUPPORTED"));
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioChannels, 2);
});

// ── plan §61 non-regression guarantees ──
test("§61: audio incompatible never forces a video transcode", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1920, height: 1080 } }),
    client: client({ videoCapabilities: [{ codec: "hevc" }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
  });
  assert.notEqual(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "TRANSCODE");
});

test("§61: container incompatible never forces a codec transcode (remux only)", () => {
  const plan = decidePlayback({
    media: media({ container: "matroska,webm", audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }] }),
    client: client(),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "REMUX");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "COPY");
  assert.equal(plan.containerAction, "REMUX");
});

test("§61: a convertible text subtitle never forces a video transcode", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
      subtitleTracks: [{ index: 2, codec: "ass", type: "text", default: false, forced: false }],
    }),
    client: client({ subtitleCapabilities: [{ codec: "ass", convertible: true }] }),
    server: FFMPEG_OK,
    selectedSubtitle: 2,
  });
  assert.equal(plan.subtitleAction, "CONVERT");
  assert.equal(plan.videoAction, "COPY");
  assert.notEqual(plan.mode, "TRANSCODE");
});

test("§61: Plex is never chosen while ffmpeg is available, even when a transcode is required", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }), // HEVC unsupported → must transcode
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
});

// ── TODO_POST_MOTEUR_LECTURE.md item 4 — server-power-aware encoder pick ──
test("item 4: no hardware encoder available → falls back to software with a fast preset (weak-server case)", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264"], hardwareAcceleration: {} },
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.targetVideoCodec, "h264");
  assert.equal(plan.videoEncoderImpl, "libx264");
  assert.equal(plan.encoderPreset, "veryfast");
});

test("item 4: a hardware encoder for the exact target codec is preferred over software, no preset needed", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "h264_nvenc"], hardwareAcceleration: { nvenc: true } },
  });
  assert.equal(plan.targetVideoCodec, "h264");
  assert.equal(plan.videoEncoderImpl, "h264_nvenc");
  assert.equal(plan.encoderPreset, undefined);
});

test("item 4: a hardware encoder for a DIFFERENT codec never gets picked for this one (per-codec check, not just the aggregate hardwareAcceleration flag)", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "mpeg2video", width: 1920, height: 1080 } }),
    client: client({ videoCapabilities: [{ codec: "hevc" }] }), // only hevc offered → target is hevc
    // Server has an nvenc encoder, but only for h264 — not for the hevc target.
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "libx265", "h264_nvenc"], hardwareAcceleration: { nvenc: true } },
  });
  assert.equal(plan.targetVideoCodec, "hevc");
  assert.equal(plan.videoEncoderImpl, "libx265");
  assert.equal(plan.encoderPreset, "veryfast");
});

// ── real bug found live in production (2026-08-24): "ça retranscode toutes
// les 5 secondes" — a 4K source with no verified hardware encoder got
// targetVideoCodec=av1 purely from the client's decode preference, handing
// libsvtav1 a software encode it could not keep up with in real time
// (sampled live: ~2.0s of new playback per ~5.3s wall time). ──
test("no verified hardware encoder for ANY codec the client prefers → falls back to h264 target, not av1/hevc, to stay realtime-capable in software", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "mpeg2video", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "av1" }, { codec: "hevc" }, { codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "libx265", "libsvtav1"], hardwareAcceleration: {} },
  });
  assert.equal(plan.targetVideoCodec, "h264");
  assert.equal(plan.videoEncoderImpl, "libx264");
  assert.equal(plan.encoderPreset, "veryfast");
});

test("a verified hardware encoder for av1 IS trusted and still preferred over h264 — hardware encoding doesn't have the software realtime problem", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "mpeg2video", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "av1" }, { codec: "hevc" }, { codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "libx265", "libsvtav1", "av1_nvenc"], hardwareAcceleration: { nvenc: true } },
  });
  assert.equal(plan.targetVideoCodec, "av1");
  assert.equal(plan.videoEncoderImpl, "av1_nvenc");
  assert.equal(plan.encoderPreset, undefined);
});

test("ffmpeg unavailable never delegates to Plex Transcoder", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: FFMPEG_DOWN,
  });
  assert.equal(plan.mode, "UNSUPPORTED");
  assert.ok(plan.reasons.includes("FFMPEG_UNAVAILABLE"));
  assert.ok(plan.reasons.includes("MOVVIZ_TRANSCODER_UNAVAILABLE"));
});

// ── plan §74 success criteria — the four worked examples ──
test("§74 Cas 1: high-end Android TV, everything compatible → DIRECT_PLAY", () => {
  const plan = decidePlayback({
    media: media({
      container: "matroska,webm",
      video: { index: 0, codec: "hevc", profile: "Main 10", width: 3840, height: 2160, bitDepth: 10, hdr: { type: "hdr10" } },
      audioTracks: [{ index: 1, codec: "truehd", channels: 8, default: true, forced: false }],
      subtitleTracks: [{ index: 2, codec: "subrip", type: "text", default: false, forced: false }],
    }),
    client: client({
      clientType: "android-tv",
      containers: ["mkv", "mp4"],
      videoCapabilities: [{ codec: "hevc", bitDepths: [8, 10], hdr: ["sdr", "hdr10"] }],
      audioCapabilities: [{ codec: "truehd", passthrough: true }],
      subtitleCapabilities: [{ codec: "subrip", nativeRender: true }],
    }),
    server: FFMPEG_OK,
    selectedSubtitle: 2,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "COPY");
  assert.equal(plan.containerAction, "COPY");
});

test("§74 Cas 2: desktop Edge — HEVC ok, TrueHD unsupported, MKV remuxed → DIRECT_STREAM", () => {
  const plan = decidePlayback({
    media: media({
      container: "matroska,webm",
      video: { index: 0, codec: "hevc", profile: "Main 10", width: 3840, height: 2160, bitDepth: 10, hdr: { type: "hdr10" } },
      audioTracks: [{ index: 1, codec: "truehd", channels: 8, default: true, forced: false }],
      subtitleTracks: [{ index: 2, codec: "subrip", type: "text", default: false, forced: false }],
    }),
    client: client({
      containers: ["mp4"],
      videoCapabilities: [{ codec: "hevc", bitDepths: [8, 10], hdr: ["sdr", "hdr10"] }],
      audioCapabilities: [{ codec: "aac", decode: true }], // no TrueHD
      subtitleCapabilities: [{ codec: "subrip", nativeRender: true }],
    }),
    server: FFMPEG_OK,
    selectedSubtitle: 2,
  });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioCodec, "aac");
  assert.equal(plan.containerAction, "REMUX");
  assert.equal(plan.subtitleAction, "DIRECT");
});

test("Windows Edge can keep supported Dolby Digital Plus or force AAC without re-encoding HEVC", async (t) => {
  const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0";
  const canPlayType = (mime: string) => /hev1\.1|mp4a\.40\.2|ac-3|ec-3/.test(mime) ? "probably" : "";
  t.mock.getter(globalThis, "navigator", () => ({ userAgent, maxTouchPoints: 0 }));
  Object.defineProperties(globalThis, {
    document: { configurable: true, value: { createElement: () => ({ canPlayType }) } },
    window: { configurable: true, value: { MediaSource: class {} } },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  });

  const input = media({
    video: { index: 0, codec: "hevc", width: 1920, height: 817, bitDepth: 8 },
    audioTracks: [
      { index: 1, codec: "eac3", channels: 6, default: true },
      { index: 2, codec: "aac", channels: 2, default: false },
    ],
  });
  const edge = await detectDesktopClientProfile("d1", "1.0");
  const request = { media: input, client: edge, server: FFMPEG_OK };
  assert.equal(decidePlayback(request).audioAction, "COPY");

  const plan = decidePlayback({ ...request, forceDolbyDigitalPlusAac: true });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioCodec, "aac");
  assert.equal(plan.targetAudioChannels, 2);
  assert.ok(plan.reasons.includes("FORCED_AAC_COMPATIBILITY"));
  assert.equal(decidePlayback({ ...request, forceDolbyDigitalPlusAac: true, selectedAudio: 2 }).audioAction, "COPY");

  const edgeWithoutDolby = { ...edge, audioCapabilities: edge.audioCapabilities.filter((cap) => cap.codec !== "eac3") };
  const unsupported = decidePlayback({ ...request, client: edgeWithoutDolby });
  assert.equal(unsupported.audioAction, "TRANSCODE");
  assert.ok(unsupported.reasons.includes("AUDIO_CODEC_UNSUPPORTED"));
});

test("§74 Cas 3: old client — HEVC and DTS both unsupported → TRANSCODE (HEVC→H264, DTS→AAC)", () => {
  const plan = decidePlayback({
    media: media({
      container: "matroska,webm",
      video: { index: 0, codec: "hevc", width: 1920, height: 1080 },
      audioTracks: [{ index: 1, codec: "dts", channels: 6, default: true, forced: false }],
    }),
    client: client({
      videoCapabilities: [{ codec: "h264" }],
      audioCapabilities: [{ codec: "aac", decode: true }],
    }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.targetVideoCodec, "h264");
  assert.equal(plan.audioAction, "TRANSCODE");
  assert.equal(plan.targetAudioCodec, "aac");
});

test("§74 Cas 4: total Movviz unavailability (no ffmpeg, video also needs transcoding) → UNSUPPORTED, never Plex Transcoder", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1920, height: 1080 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: FFMPEG_DOWN,
  });
  assert.equal(plan.mode, "UNSUPPORTED");
});

// ── audio track selection ──
test("selectedAudio picks the requested track over the default one", () => {
  const plan = decidePlayback({
    media: media({
      audioTracks: [
        { index: 1, codec: "aac", channels: 2, default: true, forced: false },
        { index: 2, codec: "dts", channels: 6, default: false, forced: false },
      ],
    }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    selectedAudio: 2,
  });
  // Track 2 (DTS) was explicitly selected and isn't supported — must transcode, not silently fall back to track 1.
  assert.equal(plan.audioAction, "TRANSCODE");
});

// ── HDR / Dolby Vision ──
// Absolute rule (explicit instruction, 2026-08-24, after a real weak-hardware
// transcode fell permanently behind real time on HDR/DV content): an HDR/DV
// mismatch alone NEVER forces a video transcode any more — only a genuinely
// hard reason does. The video is still copied as-is; only audio/container
// change if THEY need it. Reason codes are still recorded for diagnostics.
test("Dolby Vision unsupported by client no longer forces a video transcode by itself — video stays COPY, DOLBY_VISION_UNSUPPORTED still recorded", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "dolby-vision", dolbyVisionProfile: 7 } } }),
    client: client({ videoCapabilities: [{ codec: "hevc", hdr: ["sdr", "hdr10"] }] }), // no dolby-vision
    server: FFMPEG_OK,
  });
  // media()'s default audio (dts) and container (matroska,webm) both still
  // mismatch client()'s defaults (aac-only, mp4-only) — DIRECT_STREAM, not
  // DIRECT_PLAY, but video itself is never touched for the DV mismatch.
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.ok(plan.reasons.includes("DOLBY_VISION_UNSUPPORTED"));
});

test("HDR10 supported by client → no transcode needed for HDR alone", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a", // isolate HDR from the container check — matroska(default) vs this client's mp4-only containers would independently force a REMUX
      video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "hdr10" } },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", hdr: ["sdr", "hdr10"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
});

// ── Phase 14: DV base-layer fallback + HDR→SDR tone mapping ──
test("§29: a backward-compatible Dolby Vision file (real base-layer id) direct-plays on an HDR10-only client, no transcode", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "dolby-vision", dolbyVisionProfile: 8, dolbyVisionBaseLayerCompatibility: "hdr10" } },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", hdr: ["sdr", "hdr10"] }] }), // no dolby-vision declared
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.ok(!plan.reasons.includes("DOLBY_VISION_UNSUPPORTED"));
});

test("§29: a non-backward-compatible Dolby Vision profile (no base-layer id) ALSO never forces a video transcode by itself now — same absolute rule applies regardless of backward-compatibility", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "dolby-vision", dolbyVisionProfile: 5 } } }),
    client: client({ videoCapabilities: [{ codec: "hevc", hdr: ["sdr", "hdr10"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.ok(plan.reasons.includes("DOLBY_VISION_UNSUPPORTED"));
  // No video transcode is happening at all, so there's nothing to tonemap.
  assert.equal(plan.toneMap, undefined);
});

test("§29: HDR10 source with no matching client HDR capability at all → no longer forces a video transcode by itself, video still copied", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "hdr10" } } }),
    client: client({ videoCapabilities: [{ codec: "hevc" }] }), // no hdr array at all
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.ok(plan.reasons.includes("HDR_UNSUPPORTED"));
  assert.equal(plan.toneMap, undefined);
});

test("§29 (superseded 2026-08-24, absolute rule): an HDR mismatch NEVER sets toneMap, even when a video transcode is ALREADY forced for a real (hard) reason", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", profile: "Main 10", width: 1920, height: 1080, hdr: { type: "hdr10" } } }),
    // Main 10 profile unsupported (hard reason, forces TRANSCODE regardless
    // of HDR) + no HDR capability declared — HDR_UNSUPPORTED is still
    // recorded for diagnostics, but toneMap is never set: HDR/DV content is
    // never tonemapped to SDR, full stop, not even as a "free" add-on to an
    // already-forced transcode (explicit product rule, 2026-08-24 — a
    // non-DV-aware client just renders the HDR10/DV base layer as-is).
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.ok(plan.reasons.includes("VIDEO_PROFILE_UNSUPPORTED"));
  assert.ok(plan.reasons.includes("HDR_UNSUPPORTED"));
  assert.equal(plan.toneMap, undefined);
});

test("§29: an SDR source never sets toneMap even when the video needs a transcode for an unrelated reason", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }), // no hdr field at all — SDR
    client: client({ videoCapabilities: [{ codec: "h264" }] }), // hevc unsupported → forces transcode
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.toneMap, undefined);
});

// ── resolution cap on forced transcodes (real gap found by an audit agent — no downscale ever applied before this) ──
test("client resolution limit forces the transcode down to the client's own maxWidth", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264", maxWidth: 1920, maxHeight: 1080 }] }), // hevc unsupported at all → target h264, and h264 itself caps at 1080p
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.targetVideoWidth, 1920);
});

test("a software encoder (no hardware available) caps a 4K source at 1920 even with no client resolution limit — weak-server speed safety net", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }), // no maxWidth declared
    server: { ...FFMPEG_OK, videoEncoders: ["libx264"], hardwareAcceleration: {} }, // no hardware encoder
  });
  assert.equal(plan.videoEncoderImpl, "libx264");
  assert.equal(plan.targetVideoWidth, 1920);
});

// ── real bug found live in production (2026-08-24): "Dragons" (4K Dolby
// Vision) still fell hopelessly behind real time even after the h264
// software-target fix AND the 1920px cap — the zscale/tonemap HDR→SDR chain
// is a real, substantial extra cost on top of decode+scale+encode, isolated
// by elimination (same-resolution SDR 4K software transcode, no tonemap,
// stayed ahead of real time at the same 1920px cap — see "Soixante 9" in
// the same session). ──
// Video Profile "Main" (not "Main 10") is the hard reason forcing TRANSCODE
// here — HDR mismatch alone no longer would (absolute rule above). Keeps
// this test's real purpose (tonemap's resolution/preset impact once a
// transcode is already unavoidable) intact without relying on behavior that
// no longer exists, and avoids declaring a client maxWidth (which would
// short-circuit pickTargetVideoWidth before the tonemap-specific cap ever
// applies).
test("§29 (superseded 2026-08-24): software encoding an HDR source that needs a forced transcode gets the PLAIN software cap (1920), never the old tighter tonemap-specific one (720) — toneMap can no longer be true, so that cap can no longer apply", () => {
  const plan = decidePlayback({
    media: media({
      video: { index: 0, codec: "hevc", profile: "Main 10", width: 3840, height: 2160, hdr: { type: "hdr10" } },
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "libx265"], hardwareAcceleration: {} },
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.toneMap, undefined);
  assert.equal(plan.videoEncoderImpl, "libx265");
  assert.equal(plan.targetVideoWidth, 1920);
  assert.equal(plan.encoderPreset, "veryfast");
});

test("§29 (superseded 2026-08-24): a hardware encoder with an HDR source needing a forced transcode gets no tonemap and no software-speed cap", () => {
  const plan = decidePlayback({
    media: media({
      video: { index: 0, codec: "hevc", profile: "Main 10", width: 3840, height: 2160, hdr: { type: "hdr10" } },
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx265", "hevc_nvenc"], hardwareAcceleration: { nvenc: true } },
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.toneMap, undefined);
  assert.equal(plan.videoEncoderImpl, "hevc_nvenc");
  assert.equal(plan.targetVideoWidth, undefined);
  assert.equal(plan.encoderPreset, undefined);
});

test("dolby-vision source needing a forced transcode (unrelated hard reason) never gets toneMap either — the absolute rule covers DV, not just HDR10", () => {
  const plan = decidePlayback({
    media: media({
      video: { index: 0, codec: "hevc", profile: "Main 10", width: 3840, height: 2160, hdr: { type: "dolby-vision" } },
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.ok(plan.reasons.includes("DOLBY_VISION_UNSUPPORTED"));
  assert.equal(plan.toneMap, undefined);
});

// container "mp4" + an aac audio track matching the default client's own
// aac-decode capability — isolates the assertion to HDR alone, since a
// container or audio mismatch would force a REMUX/DIRECT_STREAM plan on its
// own regardless of HDR.
const mp4AacVideo = (overrides: Partial<MediaDescriptor["video"]> = {}) =>
  media({
    container: "mp4",
    video: { index: 0, codec: "hevc", profile: "Main", width: 1920, height: 1080, ...overrides },
    audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
  });

test("a fully compatible HDR source (no hard reason at all) direct-plays untouched — HDR mismatch alone never forces anything", () => {
  const plan = decidePlayback({
    media: mp4AacVideo({ hdr: { type: "hdr10" } }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }] }), // decodes hevc fine, no hdr capability declared
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.equal(plan.toneMap, undefined);
  assert.ok(plan.reasons.includes("HDR_UNSUPPORTED"));
});

test("a client that DOES declare HDR support never gets HDR_UNSUPPORTED recorded at all", () => {
  const plan = decidePlayback({
    media: mp4AacVideo({ hdr: { type: "hdr10" } }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"], hdr: ["hdr10"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.equal(plan.toneMap, undefined);
  assert.ok(!plan.reasons.includes("HDR_UNSUPPORTED"));
});

test("dolby-vision with a matching base-layer-compatibility fallback (client declares hdr10 support) never gets DOLBY_VISION_UNSUPPORTED or toneMap", () => {
  const plan = decidePlayback({
    media: mp4AacVideo({ hdr: { type: "dolby-vision", dolbyVisionBaseLayerCompatibility: "hdr10" } }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"], hdr: ["hdr10"] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.equal(plan.toneMap, undefined);
  assert.ok(!plan.reasons.includes("DOLBY_VISION_UNSUPPORTED"));
});

test("HDR source needing subtitle BURN (unrelated to HDR) still never gets toneMap", () => {
  const plan = decidePlayback({
    media: media({
      video: { index: 0, codec: "hevc", profile: "Main", width: 1920, height: 1080, hdr: { type: "hdr10" } },
      subtitleTracks: [{ index: 3, codec: "hdmv_pgs_subtitle", type: "image" }],
    }),
    client: client({ videoCapabilities: [{ codec: "hevc", profiles: ["Main"] }], subtitleCapabilities: [] }),
    server: FFMPEG_OK,
    selectedSubtitle: 3,
  });
  assert.equal(plan.subtitleAction, "BURN");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.toneMap, undefined);
});

test("a hardware encoder never gets a software-speed resolution cap — real GPU/QSV/etc. keeps up with 4K at real time", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 3840, height: 2160 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264", "h264_nvenc"], hardwareAcceleration: { nvenc: true } },
  });
  assert.equal(plan.videoEncoderImpl, "h264_nvenc");
  assert.equal(plan.targetVideoWidth, undefined);
});

test("a source already at or under 1920 wide never gets a resolution target — nothing to downscale", () => {
  const plan = decidePlayback({
    media: media({ video: { index: 0, codec: "hevc", width: 1280, height: 720 } }),
    client: client({ videoCapabilities: [{ codec: "h264" }] }),
    server: { ...FFMPEG_OK, videoEncoders: ["libx264"], hardwareAcceleration: {} },
  });
  assert.equal(plan.targetVideoWidth, undefined);
});

// ── subtitles ──
test("PGS (image) subtitle with no image-capable client → BURN, and only then a video transcode", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
      subtitleTracks: [{ index: 2, codec: "hdmv_pgs_subtitle", type: "image", default: false, forced: false }],
    }),
    client: client({ subtitleCapabilities: [{ codec: "hdmv_pgs_subtitle", embeddedSupported: false }] }),
    server: FFMPEG_OK,
    selectedSubtitle: 2,
  });
  assert.equal(plan.subtitleAction, "BURN");
  assert.equal(plan.mode, "TRANSCODE");
  assert.ok(plan.reasons.includes("SUBTITLE_BURN_REQUIRED"));
});

test("no subtitle selected → subtitleAction NONE, never influences the plan", () => {
  const plan = decidePlayback({
    media: media({ container: "mov,mp4,m4a", audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }] }),
    client: client(),
    server: FFMPEG_OK,
    selectedSubtitle: null,
  });
  assert.equal(plan.subtitleAction, "NONE");
  assert.equal(plan.mode, "DIRECT_PLAY");
});

// ── reasons are always populated on anything less than a clean direct play ──
test("every non-direct-play plan carries at least one reason", () => {
  const plan = decidePlayback({
    media: media({ audioTracks: [{ index: 1, codec: "dts", channels: 6, default: true, forced: false }] }),
    client: client(),
    server: FFMPEG_OK,
  });
  assert.notEqual(plan.mode, "DIRECT_PLAY");
  assert.ok(plan.reasons.length > 0);
});


test("selected French AAC track is the only audio truth even when English DTS is also present", () => {
  const plan = decidePlayback({
    media: media({
      audioTracks: [
        { index: 1, codec: "dts", language: "eng", channels: 6, default: true },
        { index: 2, codec: "aac", language: "fra", channels: 2, default: false },
      ],
    }),
    client: client({ audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
    selectedAudio: 2,
  });
  assert.equal(plan.audioAction, "COPY");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.mode, "REMUX"); // MKV→MP4 only; DTS on another track is irrelevant
  assert.ok(!plan.reasons.includes("AUDIO_CODEC_UNSUPPORTED"));
});

test("HDR→SDR remains forbidden below the measured 3x threshold", () => {
  const plan = decidePlayback({
    media: media({ container: "mp4", video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "hdr10" } }, audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true }] }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "hevc", hdr: ["sdr"] }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    performance: { toneMapRealtimeFactor: 2.99 },
  });
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.toneMap, undefined);
});

test("HDR→SDR is allowed at a measured 3x or better and becomes a video transcode reason", () => {
  const plan = decidePlayback({
    media: media({ container: "mp4", video: { index: 0, codec: "hevc", width: 1920, height: 1080, hdr: { type: "hdr10" } }, audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true }] }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "hevc", hdr: ["sdr"] }, { codec: "h264", hdr: ["sdr"] }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    performance: { toneMapRealtimeFactor: 3.0 },
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.toneMap, true);
  assert.equal(plan.audioAction, "COPY");
});


test("selected French AAC track ignores unselected English DTS and never transcodes video/audio", () => {
  const plan = decidePlayback({
    media: media({
      container: "matroska,webm",
      video: { index: 0, codec: "hevc", width: 1920, height: 1080 },
      audioTracks: [
        { index: 1, codec: "dts", language: "eng", channels: 6, default: true, forced: false },
        { index: 2, codec: "aac", language: "fra", channels: 2, default: false, forced: false },
      ],
    }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "hevc" }], audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
    selectedAudio: 2,
  });
  assert.equal(plan.mode, "REMUX");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "COPY");
  assert.ok(plan.reasons.includes("AUDIO_TRACK_SELECTION_REQUIRED"));
});

test("selected English DTS transcodes audio only while video remains bit-exact copy", () => {
  const plan = decidePlayback({
    media: media({
      video: { index: 0, codec: "hevc", width: 1920, height: 1080 },
      audioTracks: [
        { index: 1, codec: "aac", language: "fra", channels: 2, default: true, forced: false },
        { index: 2, codec: "dts", language: "eng", channels: 6, default: false, forced: false },
      ],
    }),
    client: client({ videoCapabilities: [{ codec: "hevc" }], audioCapabilities: [{ codec: "aac", decode: true, maxChannels: 2 }] }),
    server: FFMPEG_OK,
    selectedAudio: 2,
  });
  assert.equal(plan.mode, "DIRECT_STREAM");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "TRANSCODE");
});


// ── v1.24.05 — explicit quality is a unified planner constraint ──
test("quality 1080p forces a 4K-compatible source to TRANSCODE, never remux-copy HEVC/H264", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      video: { index: 0, codec: "h264", width: 3840, height: 2160, fps: 24 },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({
      containers: ["mp4"],
      videoCapabilities: [{ codec: "h264", maxWidth: 3840 }],
      audioCapabilities: [{ codec: "aac", decode: true }],
    }),
    server: FFMPEG_OK,
    quality: "1080p",
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.targetVideoWidth, 1920);
  assert.equal(plan.audioAction, "COPY");
  assert.ok(plan.reasons.includes("FORCED_QUALITY"));
});

test("quality never upscales: asking 4K for a 1080p compatible source stays DIRECT_PLAY", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      video: { index: 0, codec: "h264", width: 1920, height: 1080, fps: 24 },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "h264", maxWidth: 3840 }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    quality: "4k",
  });
  assert.equal(plan.mode, "DIRECT_PLAY");
  assert.equal(plan.targetVideoWidth, undefined);
  assert.ok(!plan.reasons.includes("FORCED_QUALITY"));
});

test("unsupported HEVC at original quality transcodes to a browser-supported codec instead of returning copied HEVC", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      video: { index: 0, codec: "hevc", width: 3840, height: 2160, fps: 24 },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "h264", maxWidth: 3840 }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    quality: "original",
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.targetVideoCodec, "h264");
});

test("selected French AAC stays COPY when English DTS exists but is unselected, even during requested video downscale", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a",
      video: { index: 0, codec: "h264", width: 3840, height: 2160, fps: 24 },
      audioTracks: [
        { index: 1, codec: "aac", language: "fra", channels: 2, default: true, forced: false },
        { index: 2, codec: "dts", language: "eng", channels: 6, default: false, forced: false },
      ],
    }),
    client: client({ containers: ["mp4"], videoCapabilities: [{ codec: "h264", maxWidth: 3840 }], audioCapabilities: [{ codec: "aac", decode: true }] }),
    server: FFMPEG_OK,
    selectedAudio: 1,
    quality: "1080p",
  });
  assert.equal(plan.mode, "TRANSCODE");
  assert.equal(plan.videoAction, "TRANSCODE");
  assert.equal(plan.targetVideoWidth, 1920);
  assert.equal(plan.audioAction, "COPY");
  assert.ok(!plan.reasons.includes("AUDIO_CODEC_UNSUPPORTED"));
});

// ── navigateur avec tampon profond : aucun conteneur déclaré, le .mp4 passe aussi par le flux serveur ──
test("profil sans conteneur : un .mp4 H.264/AAC est copié (REMUX), jamais ré-encodé ni en lecture directe", () => {
  const plan = decidePlayback({
    media: media({
      container: "mov,mp4,m4a,3gp,3g2,mj2",
      video: { index: 0, codec: "h264", profile: "High", level: "40", width: 1920, height: 1080, fps: 24, bitDepth: 8 },
      audioTracks: [{ index: 1, codec: "aac", channels: 2, default: true, forced: false }],
    }),
    client: client({ containers: [], videoCapabilities: [{ codec: "h264", bitDepths: [8] }] }),
    server: FFMPEG_OK,
  });
  assert.equal(plan.mode, "REMUX");
  assert.equal(plan.videoAction, "COPY");
  assert.equal(plan.audioAction, "COPY");
});
