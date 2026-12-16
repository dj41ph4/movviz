import { test } from "node:test";
import assert from "node:assert/strict";
import { audioFormatName, audioTrackLabel } from "@/lib/playback/trackLabels";

// Profils réels : ffprobe (« DTS-HD MA + DTS:X ») et Plex (« ma », sans DTS:X ni Atmos).
const cases: Array<[Parameters<typeof audioTrackLabel>[0], string]> = [
  [{ language: "Français", codec: "dts", channels: 8, profile: "DTS-HD MA" }, "Français · DTS-HD MA 7.1"],
  [{ language: "English", codec: "dts", channels: 8, profile: "DTS-HD MA + DTS:X" }, "English · DTS:X 7.1"],
  [{ language: "English", codec: "dts", channels: 8, profile: "DTS-HD MA + DTS:X IMAX" }, "English · DTS:X 7.1"],
  [{ language: "English", codec: "truehd", channels: 8, profile: "Dolby TrueHD + Dolby Atmos" }, "English · TrueHD Atmos 7.1"],
  [{ language: "English", codec: "eac3", channels: 6, profile: "Dolby Digital Plus + Dolby Atmos" }, "English · E-AC-3 Atmos 5.1"],
  [{ language: "Français", codec: "dca", channels: 6, profile: "ma", title: "VFF DTS-HD MA 5.1" }, "Français · DTS-HD MA 5.1 · VFF"],
  [{ language: "English", codec: "truehd", channels: 8, profile: "", title: "TrueHD Atmos 7.1" }, "English · TrueHD Atmos 7.1"],
  [{ language: "Français", codec: "dts", channels: 6, profile: "DTS" }, "Français · DTS 5.1"],
  [{ language: "Français", codec: "dts", channels: 6 }, "Français · DTS 5.1"],
  [{ language: "Français", codec: "ac3", channels: 6, title: "Commentaire HD" }, "Français · AC-3 5.1 · Commentaire HD"],
  [{ language: "Français", codec: "aac", channels: 2, profile: "LC" }, "Français · AAC 2.0"],
  [{ language: "Français", codec: "dts", channels: 6, profile: "DTS-ES" }, "Français · DTS-ES 5.1"],
  [{ language: "Français", codec: "dts", channels: 2, profile: "DTS Express" }, "Français · DTS Express 2.0"],
  [{ language: "Français", codec: "dts", channels: 6, profile: "DTS-HD HRA" }, "Français · DTS-HD HRA 5.1"],
  [{ language: "Français", codec: "ac3", channels: 6, title: "Atmos" }, "Français · AC-3 5.1 · Atmos"],
];

test("libellé exact du format audio des pistes", () => {
  for (const [input, expected] of cases) assert.equal(audioTrackLabel(input), expected, JSON.stringify(input));
});

test("le titre ne donne DTS:X ou Atmos qu'à une famille qui peut les porter", () => {
  assert.equal(audioFormatName("aac", "", "Atmos"), "AAC");
  assert.equal(audioFormatName("truehd", "", "DTS:X"), "TrueHD");
  assert.equal(audioFormatName("dts", "DTS 96/24"), "DTS");
});
