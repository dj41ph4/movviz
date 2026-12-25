package io.github.anilbeesetti.nextlib.media3ext.ffdecoder;

import androidx.annotation.Nullable;
import androidx.media3.common.MediaLibraryInfo;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.LibraryLoader;
import androidx.media3.common.util.UnstableApi;

/** Loads the native library. Movviz copy: HEVC is the only codec built in. */
@UnstableApi
public final class FfmpegLibrary {

  static {
    MediaLibraryInfo.registerModule("media3.decoder.ffmpeg");
  }

  private static final LibraryLoader LOADER =
      new LibraryLoader("media3ext") {
        @Override
        protected void loadLibrary(String name) {
          System.loadLibrary(name);
        }
      };

  private FfmpegLibrary() {}

  /** Returns whether the underlying library is available, loading it if necessary. */
  public static boolean isAvailable() {
    return LOADER.isAvailable();
  }

  /** Returns the version of the underlying library if available, or null otherwise. */
  @Nullable
  public static String getVersion() {
    return isAvailable() ? ffmpegGetVersion() : null;
  }

  /** Returns whether the underlying library supports the specified MIME type. */
  public static boolean supportsFormat(String mimeType) {
    return isAvailable() && getCodecName(mimeType) != null;
  }

  @Nullable
  /* package */ static String getCodecName(String mimeType) {
    return MimeTypes.VIDEO_H265.equals(mimeType) ? "hevc" : null;
  }

  private static native String ffmpegGetVersion();
}
