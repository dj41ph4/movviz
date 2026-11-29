#!/bin/sh
# FFmpeg bundled in the Synology package (the Windows installer reads the same
# release in build.ps1): FFmpeg-Builds' newest static 9.x LGPL build. The
# Docker/UGREEN image keeps Alpine's own ffmpeg package.
#
# The file name is looked up in the release, never typed: FFmpeg-Builds
# renames its pinned builds on every point release, and the hard-coded n9.0
# vanished on 2026-11-29, failing the Synology and Windows builds on a 404.
#
#   fetch-ffmpeg.sh <linux64|linuxarm64> <output dir>
# Leaves ffmpeg, ffprobe and ffmpeg-build.txt (the archive name) in <output dir>.
set -eu
ffarch="$1"
out="$2"
api="https://api.github.com/repos/FFmpeg-Builds/FFmpeg-Builds/releases/tags/latest"
auth=""
[ -n "${GH_TOKEN:-}" ] && auth="Authorization: Bearer $GH_TOKEN"
name=$(curl -fsSL --retry 4 --retry-all-errors ${auth:+-H "$auth"} "$api" \
  | grep -oE "\"name\": *\"ffmpeg-n9\.[0-9]+-latest-${ffarch}-lgpl-9\.[0-9]+\.tar\.xz\"" \
  | grep -oE 'ffmpeg-n9[^"]+' | sort -t. -k2,2n | tail -n 1)
if [ -z "$name" ]; then
  echo "No FFmpeg 9.x ${ffarch} LGPL build in the FFmpeg-Builds latest release" >&2
  exit 1
fi
echo "FFmpeg: $name"
tmp=$(mktemp -d)
curl -fsSL --retry 4 --retry-all-errors --connect-timeout 30 --max-time 900 \
  -o "$tmp/ffmpeg.tar.xz" "https://github.com/FFmpeg-Builds/FFmpeg-Builds/releases/download/latest/$name"
mkdir -p "$out"
tar -xJf "$tmp/ffmpeg.tar.xz" -C "$out" --strip-components=2 --wildcards '*/bin/ffmpeg' '*/bin/ffprobe'
rm -rf "$tmp"
echo "$name" > "$out/ffmpeg-build.txt"
