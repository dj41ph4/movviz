package io.github.anilbeesetti.nextlib.media3ext.ffdecoder;

import android.view.Surface;

import androidx.annotation.Nullable;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.Assertions;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.common.util.Util;
import androidx.media3.decoder.DecoderInputBuffer;
import androidx.media3.decoder.VideoDecoderOutputBuffer;

import java.nio.ByteBuffer;
import java.util.List;

/**
 * Ffmpeg Video decoder.
 */
@UnstableApi
final class FfmpegVideoDecoder extends
        DrainingDecoder<DecoderInputBuffer, VideoDecoderOutputBuffer, FfmpegDecoderException> {

    // LINT.IfChange
    private static final int VIDEO_DECODER_SUCCESS = 0;
    private static final int VIDEO_DECODER_ERROR_INVALID_DATA = -1;
    private static final int VIDEO_DECODER_ERROR_OTHER = -2;
    private static final int VIDEO_DECODER_END_OF_STREAM = -4;
    // LINT.ThenChange(../../../../../../../jni/ffmpeg_jni.cc)

    private final String codecName;
    private long nativeContext;
    @Nullable
    private final byte[] extraData;
    private Format format;
    @Nullable
    private Format lastInputFormat;
    private boolean firstSamplePending;

    @C.VideoOutputMode
    private volatile int outputMode;

    private volatile boolean skipNonReferenceFrames;

    /**
     * Creates a Ffmpeg video Decoder.
     *
     * @param numInputBuffers        Number of input buffers.
     * @param numOutputBuffers       Number of output buffers.
     * @param initialInputBufferSize The initial size of each input buffer, in bytes.
     * @param threads                Number of threads libgav1 will use to decode.
     * @throws FfmpegDecoderException Thrown if an exception occurs when initializing the
     *                                decoder.
     */
    public FfmpegVideoDecoder(int numInputBuffers, int numOutputBuffers, int initialInputBufferSize, int threads, Format format) throws FfmpegDecoderException {
        super(new DecoderInputBuffer[numInputBuffers], new VideoDecoderOutputBuffer[numOutputBuffers]);

        if (!FfmpegLibrary.isAvailable()) {
            throw new FfmpegDecoderException("Failed to load decoder native library.");
        }
        assert format.sampleMimeType != null;
        codecName = Assertions.checkNotNull(FfmpegLibrary.getCodecName(format.sampleMimeType));
        extraData = getExtraData(format.sampleMimeType, format.initializationData);
        this.format = format;
        nativeContext = ffmpegInitialize(codecName, extraData, threads);
        if (nativeContext == 0) {
            throw new FfmpegDecoderException("Failed to initialize decoder.");
        }
        setInitialInputBufferSize(initialInputBufferSize);
    }

    /**
     * Returns FFmpeg-compatible codec-specific initialization data ("extra data"), or {@code null} if
     * not required.
     */
    @Nullable
    private static byte[] getExtraData(String mimeType, List<byte[]> initializationData) {
        if (initializationData.isEmpty()) return null;
        switch (mimeType) {
            case MimeTypes.VIDEO_H264 -> {
                byte[] sps = initializationData.get(0);
                byte[] pps = initializationData.get(1);
                byte[] extraData = new byte[sps.length + pps.length];
                System.arraycopy(sps, 0, extraData, 0, sps.length);
                System.arraycopy(pps, 0, extraData, sps.length, pps.length);
                return extraData;
            }
            case MimeTypes.VIDEO_H265 -> {
                return initializationData.get(0);
            }
            default -> {
                // Other codecs do not require extra data.
                return null;
            }
        }
    }

    @Override
    public String getName() {
        return "ffmpeg" + FfmpegLibrary.getVersion() + "-" + codecName;
    }

    /**
     * Sets the output mode for frames rendered by the decoder.
     *
     * @param outputMode The output mode.
     */
    public void setOutputMode(@C.VideoOutputMode int outputMode) {
        this.outputMode = outputMode;
    }

    /** Ecarte, avant decodage, les images dont aucune autre ne depend. */
    public void setSkipNonReferenceFrames(boolean skip) {
        skipNonReferenceFrames = skip;
    }

    @Override
    protected DecoderInputBuffer createInputBuffer() {
        return new DecoderInputBuffer(DecoderInputBuffer.BUFFER_REPLACEMENT_MODE_DIRECT);
    }

    @Override
    protected VideoDecoderOutputBuffer createOutputBuffer() {
        return new VideoDecoderOutputBuffer(this::releaseOutputBuffer);
    }

    @Override
    protected FfmpegDecoderException createUnexpectedDecodeException(Throwable error) {
        return new FfmpegDecoderException("Unexpected decode error", error);
    }

    /**
     * Une entree donne au plus une image. L'entree de fin de flux est representee jusqu'a ce que
     * le decodeur ait rendu ses dernieres images (retard des threads et de la reorganisation).
     */
    @Override
    protected boolean decode(DecoderInputBuffer inputBuffer, VideoDecoderOutputBuffer outputBuffer, boolean reset)
            throws FfmpegDecoderException {
        if (reset) {
            nativeContext = ffmpegReset(nativeContext);
            firstSamplePending = false;
            if (nativeContext == 0) {
                throw new FfmpegDecoderException("Error resetting (see logcat).");
            }
        }
        boolean endOfStream = inputBuffer.isEndOfStream();
        ByteBuffer inputData = endOfStream ? null : Util.castNonNull(inputBuffer.data);
        if (!endOfStream) {
            firstSamplePending |= inputBuffer.isFirstSample();
            lastInputFormat = inputBuffer.format;
        }
        // null = vidange ; sans effet si elle est deja commencee.
        // Apres un saut, les images d'avant la cible ne servent que de reference.
        boolean skip = !endOfStream
                && (skipNonReferenceFrames || !isAtLeastOutputStartTimeUs(inputBuffer.timeUs));
        int sendResult = ffmpegSendPacket(
                nativeContext, inputData, inputData == null ? 0 : inputData.limit(), inputBuffer.timeUs, skip);
        if (sendResult == VIDEO_DECODER_ERROR_OTHER) {
            throw new FfmpegDecoderException("ffmpegDecode error: (see logcat)");
        } else if (sendResult == VIDEO_DECODER_ERROR_INVALID_DATA) {
            return false;
        }

        // decodeOnly reste faux : DrainingDecoder filtre avec l'horodatage de l'image elle-meme.
        int result = ffmpegReceiveFrame(nativeContext, outputMode, outputBuffer, /* decodeOnly= */ false);
        if (result == VIDEO_DECODER_END_OF_STREAM) {
            outputBuffer.addFlag(C.BUFFER_FLAG_END_OF_STREAM);
            return true;
        } else if (result == VIDEO_DECODER_ERROR_OTHER) {
            throw new FfmpegDecoderException("ffmpegDecode error: (see logcat)");
        } else if (result == VIDEO_DECODER_ERROR_INVALID_DATA) {
            return false;
        }
        outputBuffer.format = lastInputFormat;
        if (firstSamplePending) {
            outputBuffer.addFlag(C.BUFFER_FLAG_FIRST_SAMPLE);
            firstSamplePending = false;
        }
        return true;
    }

    @Override
    public void release() {
        super.release();
        ffmpegRelease(nativeContext);
        nativeContext = 0;
    }

    /**
     * Renders output buffer to the given surface. Must only be called when in {@link
     * C#VIDEO_OUTPUT_MODE_SURFACE_YUV} mode.
     *
     * @param outputBuffer Output buffer.
     * @param surface      Output surface.
     * @throws FfmpegDecoderException Thrown if called with invalid output mode or frame
     *                                rendering fails.
     */
    public void renderToSurface(VideoDecoderOutputBuffer outputBuffer, Surface surface)
            throws FfmpegDecoderException {
        if (outputBuffer.mode != C.VIDEO_OUTPUT_MODE_SURFACE_YUV) {
            throw new FfmpegDecoderException("Invalid output mode.");
        }
        if (ffmpegRenderFrame(
                nativeContext, surface,
                outputBuffer, outputBuffer.width, outputBuffer.height) == VIDEO_DECODER_ERROR_OTHER) {
            throw new FfmpegDecoderException("Buffer render error: ");
        }
    }

    private native long ffmpegInitialize(String codecName, @Nullable byte[] extraData, int threads);

    private native long ffmpegReset(long context);

    private native void ffmpegRelease(long context);

    private native int ffmpegRenderFrame(
            long context, Surface surface, VideoDecoderOutputBuffer outputBuffer,
            int displayedWidth,
            int displayedHeight);

    /**
     * Decodes the encoded data passed.
     *
     * @param context     Decoder context.
     * @param encodedData Encoded data.
     * @param length      Length of the data buffer.
     * @param skipNonReference Whether to discard the frame if no other frame depends on it.
     * @return {@link #VIDEO_DECODER_SUCCESS} if successful, {@link #VIDEO_DECODER_ERROR_OTHER} if an
     * error occurred.
     */
    private native int ffmpegSendPacket(long context, @Nullable ByteBuffer encodedData, int length,
                                        long inputTime, boolean skipNonReference);

    /**
     * Gets the decoded frame.
     *
     * @param context      Decoder context.
     * @param outputBuffer Output buffer for the decoded frame.
     * @return {@link #VIDEO_DECODER_SUCCESS} if successful, {@link #VIDEO_DECODER_ERROR_INVALID_DATA}
     * if successful but the frame is decode-only, {@link #VIDEO_DECODER_ERROR_OTHER} if an error
     * occurred.
     */
    private native int ffmpegReceiveFrame(
            long context, int outputMode, VideoDecoderOutputBuffer outputBuffer, boolean decodeOnly);

}