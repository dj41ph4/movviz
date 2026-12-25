#!/usr/bin/env bash
# Décodeur x265 logiciel : FFmpeg 9.0.1 (HEVC seul, NEON 10 bits) et la couche JNI
# de ce dossier, déposés dans ../src/main/jniLibs. Ne télécharge rien.
#
#   build.sh [abi...]          défaut : arm64-v8a armeabi-v7a x86_64
#
# Variables :
#   ANDROID_NDK_HOME   dossier du NDK (obligatoire, testé avec 27.3.13750724)
#   FFMPEG_TARBALL     ffmpeg-9.0.1.tar.xz (obligatoire)
#   OUT                dossier de sortie   (défaut : ../src/main/jniLibs)
#   BUILD              dossier de travail  (défaut : ./build)
#   PATCHES            0 = FFmpeg 9.0.1 d'origine, pour comparaison (défaut 1)
#   JOBS, MAKE
#
# Outils : bash, tar xz, patch, make, awk, perl non requis. nasm seulement pour
# l'assembleur x86_64 ; sans nasm, x86_64 est compilé en C (NASM_REQUIRED=1 pour
# en faire une erreur).
set -euo pipefail

VERSION=9.0.1
SHA256=cf38e0e28c7e5605942c4a77755349b0145804a397af37eb1fb4c77cb237f635
API=24
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${OUT:-$HERE/../src/main/jniLibs}
BUILD=${BUILD:-$HERE/build}
PATCHES=${PATCHES:-*.patch}
JOBS=${JOBS:-$(nproc 2>/dev/null || echo 4)}
: "${ANDROID_NDK_HOME:?chemin du NDK}"
: "${FFMPEG_TARBALL:?chemin de ffmpeg-$VERSION.tar.xz}"
[ $# -gt 0 ] || set -- arm64-v8a armeabi-v7a x86_64

EXE=
case "$(uname -s)" in
  Linux)  HOST=linux-x86_64 ;;
  Darwin) HOST=darwin-x86_64 ;;
  MINGW*|MSYS*) HOST=windows-x86_64; EXE=.exe ;;
  *) echo "Système non géré : $(uname -s)" >&2; exit 1 ;;
esac
BIN=$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/$HOST/bin
[ -x "$BIN/clang$EXE" ] || { echo "clang introuvable dans $BIN" >&2; exit 1; }
MAKE=${MAKE:-$(command -v make || echo "$ANDROID_NDK_HOME/prebuilt/$HOST/bin/make$EXE")}

echo "$SHA256  $FFMPEG_TARBALL" | sha256sum -c - >/dev/null || { echo "Archive FFmpeg inattendue" >&2; exit 1; }

for ABI in "$@"; do
  EXTRA=
  case $ABI in
    arm64-v8a)   ARCH=aarch64; CPU=armv8-a; TARGET=aarch64-linux-android ;;
    armeabi-v7a) ARCH=arm;     CPU=armv7-a; TARGET=armv7a-linux-androideabi; EXTRA="--enable-neon" ;;
    x86_64)      ARCH=x86_64;  CPU=x86-64;  TARGET=x86_64-linux-android
      if ! command -v nasm >/dev/null; then
        [ "${NASM_REQUIRED:-0}" = 0 ] || { echo "nasm absent" >&2; exit 1; }
        echo "ATTENTION : nasm absent, x86_64 compilé sans assembleur" >&2
        EXTRA=--disable-x86asm
      fi ;;
    *) echo "ABI non gérée : $ABI" >&2; exit 1 ;;
  esac
  DIR=$BUILD/$ABI
  rm -rf "$DIR"; mkdir -p "$DIR"
  xz -dc < "$FFMPEG_TARBALL" | (cd "$DIR" && tar -xf - --strip-components=1)
  cd "$DIR"
  for p in "$HERE"/patches/$PATCHES; do patch -p1 --binary < "$p"; done

  mkdir -p "$DIR/tmp"; export TMPDIR=$DIR/tmp
  # Compilation dans l'arbre : chemins relatifs, donc même résultat sous Windows et Linux.
  CC="$BIN/clang$EXE --target=$TARGET$API"
  ./configure \
    --prefix="$DIR/install" --enable-cross-compile --target-os=android \
    --arch=$ARCH --cpu=$CPU \
    --cc="$CC" --cxx="$BIN/clang++$EXE --target=$TARGET$API" --as="$CC" --ld="$CC" \
    --nm="$BIN/llvm-nm$EXE" --ar="$BIN/llvm-ar$EXE" --ranlib="$BIN/llvm-ranlib$EXE" \
    --strip="$BIN/llvm-strip$EXE" --host-cc="$CC" --pkg-config=false \
    --extra-cflags="-O3 -fPIC" --extra-ldflags="-Wl,-z,max-page-size=16384 -Wl,-z,defs" \
    --enable-shared --disable-static --disable-doc --disable-programs --disable-debug \
    --disable-autodetect --disable-everything --disable-network --disable-vulkan \
    --disable-avdevice --disable-avformat --disable-avfilter --disable-symver \
    --disable-unstable --disable-swresample --enable-swscale --enable-decoder=hevc --enable-parser=hevc $EXTRA > configure.log \
    || { tail -30 ffbuild/config.log; exit 1; }

  # Sans cela, les chemins de la machine de compilation finiraient dans les bibliothèques.
  sed 's|^#define FFMPEG_CONFIGURATION .*|#define FFMPEG_CONFIGURATION "softvideo/native/build.sh"|' config.h > config.h.tmp
  mv config.h.tmp config.h

  "$MAKE" -j"$JOBS" > make.log 2>&1 || { grep -m5 -B2 -A5 'error' make.log || tail -40 make.log; exit 1; }

  # -idirafter : sous Windows, le fichier VERSION de FFmpeg masquerait <version>.
  mkdir -p "$OUT/$ABI"
  "$BIN/clang++$EXE" --target=$TARGET$API -std=c++17 -O3 -fPIC -shared -Wall -Wextra \
    -idirafter . "$HERE"/ffcommon.cpp "$HERE"/ffvideo.cpp "$HERE"/frame_convert.cpp \
    -Llibavcodec -Llibavutil -Llibswscale -lavcodec -lavutil -lswscale -llog -landroid -ldl \
    -static-libstdc++ -Wl,-z,max-page-size=16384 -Wl,-z,defs -Wl,-soname,libmedia3ext.so -o libmedia3ext.so
  for l in libavutil/libavutil.so libavcodec/libavcodec.so libswscale/libswscale.so libmedia3ext.so; do
    "$BIN/llvm-strip$EXE" --strip-unneeded -o "$OUT/$ABI/$(basename $l)" $l
  done
  for l in "$OUT/$ABI"/*.so; do
    "$BIN/llvm-readelf$EXE" -lW "$l" | awk '$1=="LOAD" && $NF!="0x4000"{bad=1} END{exit bad}' \
      || { echo "$l : alignement différent de 16 Ko" >&2; exit 1; }
  done
  echo "$ABI : terminé"; ls -l "$OUT/$ABI"
done
