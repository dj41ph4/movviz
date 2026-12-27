import { test } from "node:test";
import assert from "node:assert/strict";
import { canLightTranscode } from "@/lib/playback/ffmpeg/lightTranscode";
import { isFfmpegQuality, lightVideoArgs } from "@/lib/playback/ffmpeg/remuxSession";
import { dolbyVision5Cube, dolbyVision5Filter, ipt5ToBt709 } from "@/lib/playback/ffmpeg/dolbyVision5";
import { plexVideoRange } from "@/lib/playback/plexSource";

const noHw = { nvenc: false, nvdec: false, qsv: false, vaapi: false, amf: false, videotoolbox: false, videotoolboxSurface: false };

test("annoncé seulement avec libx264 et sans puce vidéo", () => {
  assert.equal(canLightTranscode({ videoEncoders: ["libx264"], hardwareAcceleration: noHw }), true);
  assert.equal(canLightTranscode({ videoEncoders: ["libopenh264"], hardwareAcceleration: noHw }), false);
  assert.equal(canLightTranscode({ videoEncoders: ["libx264"], hardwareAcceleration: { ...noHw, vaapi: true } }), false);
});

test("720p au plus, étiqueté SDR seulement pour une source HDR", () => {
  assert.equal(isFfmpegQuality("leger"), true);
  const vf = (hdr: boolean) => lightVideoArgs(hdr)[1];
  assert.equal(vf(false), "scale=min(1280\\,iw):-2:flags=fast_bilinear");
  assert.match(vf(true), /^scale=min\(1280\\,iw\):-2:flags=fast_bilinear,setparams=.*color_trc=bt709/);
});

test("HDR et Dolby Vision 5 reconnus dans la piste Plex", () => {
  assert.deepEqual(plexVideoRange([{ streamType: 1, colorTrc: "smpte2084" }]), { hdr: true, dolbyVision5: false });
  assert.deepEqual(plexVideoRange([{ streamType: 1, DOVIPresent: true, DOVIProfile: 5 }]), { hdr: true, dolbyVision5: true });
  assert.deepEqual(plexVideoRange([{ streamType: 1, colorTrc: "bt709" }]), { hdr: false, dolbyVision5: false });
  assert.deepEqual(plexVideoRange([]), { hdr: false, dolbyVision5: false });
});

test("Dolby Vision 5 : gris neutres, noir noir, rouge rouge", () => {
  const near = (got: number[], want: number[]) => got.forEach((v, k) => assert.ok(Math.abs(v * 255 - want[k]) <= 3, `${got} ≠ ${want}`));
  near(ipt5ToBt709(0, 0.5, 0.5), [0, 0, 0]);
  near(ipt5ToBt709(0.5081, 0.5, 0.5), [162, 162, 162]);
  const [r, g, b] = ipt5ToBt709(0.41, 0.72, 0.62);
  assert.ok(r > g && r > b);
  assert.equal(dolbyVision5Cube().trim().split("\n").length, 33 ** 3 + 1);
  assert.match(lightVideoArgs(true, true)[1], /lut3d=/);
  assert.match(dolbyVision5Filter(1280, "C:\\t\\a.cube"), /lut3d=file='C\\:\/t\/a\.cube'/);
});
