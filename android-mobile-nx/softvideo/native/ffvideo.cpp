#include <android/log.h>
#include <android/native_window_jni.h>
#include <dlfcn.h>
#include <jni.h>

#include <algorithm>
#include <climits>
#include <cstdint>
#include <deque>
#include <memory>
#include <mutex>
#include <vector>

#include "ffcommon.h"
#include "frame_convert.h"

extern "C" {
#include <libavcodec/avcodec.h>
#include <libavutil/error.h>
#include <libavutil/opt.h>
#include <libavutil/pixdesc.h>
#include <libswscale/swscale.h>
}

// ANativeWindow_lock() implicitly connects the Surface's BufferQueue to the CPU
// producer API. Since this Surface is shared with ExoPlayer's
// MediaCodecVideoRenderer, that connection must be released once we are done, or
// a hardware codec selected for a following media item cannot connect to the
// same Surface and MediaCodec.configure() fails with IllegalArgumentException.
//
// native_window_api_disconnect() does this, but it lives in the platform-only
// <system/window.h> and is neither declared nor exported by the public NDK, so
// we reimplement it here against the stable ANativeWindow C ABI (perform()).
constexpr int NATIVE_WINDOW_API_CPU = 2;        // producer connected via ANativeWindow_lock()
constexpr int NATIVE_WINDOW_API_DISCONNECT = 14; // perform() operation code

static int native_window_api_disconnect(ANativeWindow *window, int api) {
    // Layout mirrors struct ANativeWindow from <system/window.h> up to perform().
    struct ANativeWindowAbi {
        int magic;
        int version;
        void *reserved[4];
        void (*incRef)(void *);
        void (*decRef)(void *);
        const uint32_t flags;
        const int minSwapInterval;
        const int maxSwapInterval;
        const float xdpi;
        const float ydpi;
        intptr_t oem[4];
        int (*setSwapInterval)(void *, int);
        int (*dequeueBuffer_DEPRECATED)(void *, void **);
        int (*lockBuffer_DEPRECATED)(void *, void *);
        int (*queueBuffer_DEPRECATED)(void *, void *);
        int (*query)(const void *, int, int *);
        int (*perform)(void *, int, ...);
    };
    auto *w = reinterpret_cast<ANativeWindowAbi *>(window);
    return w->perform(window, NATIVE_WINDOW_API_DISCONNECT, api);
}

namespace {

constexpr int32_t kDataSpaceUnknown = 0;
constexpr int32_t kDataSpaceBt709 = 281083904;  // ADATASPACE_BT709 : plage limitee

// Sans cette indication, Android lit un tampon YV12 en BT.601 et fausse les couleurs de la HD.
// Fonction absente avant Android 9 : l'image reste alors telle quelle.
void SetDataSpace(ANativeWindow *window, int32_t dataSpace) {
    using Function = int32_t (*)(ANativeWindow *, int32_t);
    static const auto function = [] {
        void *library = dlopen("libnativewindow.so", RTLD_NOW);
        return library ? reinterpret_cast<Function>(dlsym(library, "ANativeWindow_setBuffersDataSpace")) : nullptr;
    }();
    if (function) function(window, dataSpace);
}

// Valeurs attendues par FfmpegVideoDecoder.java.
constexpr int VIDEO_DECODER_SUCCESS = 0;
constexpr int VIDEO_DECODER_ERROR_INVALID_DATA = -1;  // aussi : « rien a afficher pour cette entree »
constexpr int VIDEO_DECODER_ERROR_OTHER = -2;
constexpr int VIDEO_DECODER_END_OF_STREAM = -4;       // seulement apres un paquet nul (vidange)

constexpr int kOutputModeYuv = 0;  // C.VIDEO_OUTPUT_MODE_YUV

// Android ImageFormat.YV12 = HAL_PIXEL_FORMAT_YV12 : Y, puis Cr, puis Cb ; dimensions paires ;
// pas chroma = ALIGN(pas luma / 2, 16).
constexpr int kImageFormatYV12 = 0x32315659;
constexpr int kLockNoSurface = -19;  // -ENODEV : la Surface n'existe plus

// Au-dela : reduction 2:1 pendant la conversion. En dessous, la moitie serait moins definie
// que l'ecran (2048x858 deviendrait 1024x429). Mettre 1920 / 1088 pour reduire des le 1080p.
constexpr int kFullMaxLongSide = 2560;
constexpr int kFullMaxShortSide = 1440;

// Un flux abime ne doit pas arreter la lecture ; un flux illisible, si.
constexpr int kMaxConsecutiveInvalid = 64;

struct FrameDeleter {
    void operator()(AVFrame *frame) const { av_frame_free(&frame); }
};
using FramePtr = std::unique_ptr<AVFrame, FrameDeleter>;

struct Target {
    int width;
    int height;
    bool half;
};

Target TargetFor(const AVFrame *frame) {
    const int longSide = std::max(frame->width, frame->height);
    const int shortSide = std::min(frame->width, frame->height);
    const bool half = longSide > kFullMaxLongSide || shortSide > kFullMaxShortSide;
    const int w = half ? (frame->width + 1) / 2 : frame->width;
    const int h = half ? (frame->height + 1) / 2 : frame->height;
    return {(w + 1) & ~1, (h + 1) & ~1, half};  // YV12 exige des dimensions paires
}

bool IsFullRange(const AVFrame *frame) {
    return frame->color_range == AVCOL_RANGE_JPEG || frame->format == AV_PIX_FMT_YUVJ420P;
}

bool IsBt601(const AVFrame *frame) {
    return frame->colorspace == AVCOL_SPC_BT470BG || frame->colorspace == AVCOL_SPC_SMPTE170M ||
           (frame->colorspace == AVCOL_SPC_UNSPECIFIED && frame->height <= 576);
}

// 4:2:0 planaire, petit-boutiste, plage limitee : tout ce que sort le HEVC courant.
int DirectDepth(const AVFrame *frame) {
    const AVPixFmtDescriptor *d = av_pix_fmt_desc_get(static_cast<AVPixelFormat>(frame->format));
    if (!d || IsFullRange(frame) || d->nb_components != 3 || d->log2_chroma_w != 1 || d->log2_chroma_h != 1 ||
        !(d->flags & AV_PIX_FMT_FLAG_PLANAR) ||
        (d->flags & (AV_PIX_FMT_FLAG_RGB | AV_PIX_FMT_FLAG_BE | AV_PIX_FMT_FLAG_HWACCEL | AV_PIX_FMT_FLAG_FLOAT))) {
        return 0;
    }
    const int depth = d->comp[0].depth;
    for (int i = 0; i < 3; i++) {
        const AVComponentDescriptor &c = d->comp[i];
        if (c.plane != i || c.depth != depth || c.shift || c.offset || c.step != (depth > 8 ? 2 : 1)) return 0;
    }
    return depth;
}

// Voie de secours : formats rares (4:2:2, 4:4:4, plage complete) et Surface RGBA.
class Scaler {
public:
    ~Scaler() { sws_freeContext(context_); }

    bool Scale(const AVFrame *frame, int width, int height, AVPixelFormat format, uint8_t *const dst[4],
               const int strides[4]) {
        const Key key{frame->width, frame->height, frame->format, width, height, format,
                      frame->colorspace, IsFullRange(frame)};
        if (!context_ || !(key == key_)) {
            sws_freeContext(context_);
            context_ = Create(key);
            key_ = key;
        }
        return context_ && sws_scale(context_, frame->data, frame->linesize, 0, frame->height, dst, strides) == height;
    }

private:
    struct Key {
        int srcW, srcH, srcFormat, dstW, dstH, dstFormat, colorspace;
        bool fullRange;
        bool operator==(const Key &o) const {
            return srcW == o.srcW && srcH == o.srcH && srcFormat == o.srcFormat && dstW == o.dstW &&
                   dstH == o.dstH && dstFormat == o.dstFormat && colorspace == o.colorspace && fullRange == o.fullRange;
        }
    };

    static SwsContext *Create(const Key &k) {
        SwsContext *c = sws_alloc_context();
        if (!c) return nullptr;
        const int matrix = k.colorspace == AVCOL_SPC_BT470BG || k.colorspace == AVCOL_SPC_SMPTE170M ? SWS_CS_ITU601
                : k.colorspace == AVCOL_SPC_BT2020_NCL ? SWS_CS_BT2020 : SWS_CS_ITU709;
        const int *coefficients = sws_getCoefficients(matrix);
        // La plage se fixe AVANT l'initialisation, sinon swscale choisit une copie qui l'ignore.
        if (av_opt_set_int(c, "srcw", k.srcW, 0) < 0 || av_opt_set_int(c, "srch", k.srcH, 0) < 0 ||
            av_opt_set_int(c, "src_format", k.srcFormat, 0) < 0 || av_opt_set_int(c, "dstw", k.dstW, 0) < 0 ||
            av_opt_set_int(c, "dsth", k.dstH, 0) < 0 || av_opt_set_int(c, "dst_format", k.dstFormat, 0) < 0 ||
            av_opt_set_int(c, "sws_flags", SWS_FAST_BILINEAR, 0) < 0 ||
            sws_setColorspaceDetails(c, coefficients, k.fullRange, coefficients, k.dstFormat == AV_PIX_FMT_RGBA,
                                     0, 1 << 16, 1 << 16) < 0 ||
            sws_init_context(c, nullptr, nullptr) < 0) {
            sws_freeContext(c);
            return nullptr;
        }
        return c;
    }

    SwsContext *context_ = nullptr;
    Key key_{};
};

// Une seule passe : lit les plans du decodeur, ecrit les plans 8 bits de destination.
bool ConvertTo420(const AVFrame *frame, const Target &target, uint8_t *y, int yStride, uint8_t *u, uint8_t *v,
                  int uvStride, Scaler &scaler) {
    const int depth = DirectDepth(frame);
    if (!depth) {
        uint8_t *const dst[4] = {y, u, v, nullptr};
        const int strides[4] = {yStride, uvStride, uvStride, 0};
        return scaler.Scale(frame, target.width, target.height, AV_PIX_FMT_YUV420P, dst, strides);
    }
    const int chromaW = (frame->width + 1) / 2, chromaH = (frame->height + 1) / 2;
    nxconv::ConvertPlane(y, yStride, target.width, target.height,
                         {frame->data[0], frame->linesize[0], frame->width, frame->height}, depth, target.half);
    nxconv::ConvertPlane(u, uvStride, target.width / 2, target.height / 2,
                         {frame->data[1], frame->linesize[1], chromaW, chromaH}, depth, target.half);
    nxconv::ConvertPlane(v, uvStride, target.width / 2, target.height / 2,
                         {frame->data[2], frame->linesize[2], chromaW, chromaH}, depth, target.half);
    return true;
}

// Rend un tampon verrouille sans l'afficher : la deconnexion vide les emplacements, la mise en
// file qui suit est donc refusee, mais la memoire est bien deverrouillee.
void DiscardLockedBuffer(ANativeWindow *window) {
    native_window_api_disconnect(window, NATIVE_WINDOW_API_CPU);
    ANativeWindow_unlockAndPost(window);
}

struct JniContext {
    ~JniContext() {
        ClearFrames();
        av_packet_free(&packet);
        releaseContext(codecContext);
    }

    // ---- Thread de decodage ----

    int SendPacket(const AVPacket *input) {
        if (draining) return input ? VIDEO_DECODER_ERROR_OTHER : VIDEO_DECODER_SUCCESS;
        int result;
        int stalled = 0;
        // EAGAIN : le paquet n'est PAS pris. On retire des images (gardees dans l'ordre) puis on
        // represente le meme paquet ; le perdre casserait toutes les images qui en dependent.
        while ((result = avcodec_send_packet(codecContext, input)) == AVERROR(EAGAIN)) {
            FramePtr frame(av_frame_alloc());
            if (!frame) return VIDEO_DECODER_ERROR_OTHER;
            const int received = avcodec_receive_frame(codecContext, frame.get());
            if (received >= 0) {
                pending.push_back(std::move(frame));
                stalled = 0;
            } else if ((received != AVERROR(EAGAIN) && received != AVERROR_INVALIDDATA) || ++stalled > 8) {
                logError("avcodec_receive_frame", received);
                return VIDEO_DECODER_ERROR_OTHER;
            }
        }
        if (!input && result >= 0) draining = true;
        if (result >= 0) return VIDEO_DECODER_SUCCESS;
        logError("avcodec_send_packet", result);
        return result == AVERROR_INVALIDDATA && ++invalidCount <= kMaxConsecutiveInvalid
               ? VIDEO_DECODER_ERROR_INVALID_DATA : VIDEO_DECODER_ERROR_OTHER;
    }

    // Prochaine image a afficher, dans l'ordre. `status` : code VIDEO_DECODER_*.
    FramePtr NextFrame(int *status) {
        for (;;) {
            FramePtr frame;
            if (!pending.empty()) {
                frame = std::move(pending.front());
                pending.pop_front();
            } else {
                frame.reset(av_frame_alloc());
                const int result = frame ? avcodec_receive_frame(codecContext, frame.get()) : AVERROR(ENOMEM);
                if (result == AVERROR_INVALIDDATA && ++invalidCount <= kMaxConsecutiveInvalid) continue;
                if (result < 0) {
                    *status = result == AVERROR(EAGAIN) ? VIDEO_DECODER_ERROR_INVALID_DATA
                            : result == AVERROR_EOF ? VIDEO_DECODER_END_OF_STREAM : VIDEO_DECODER_ERROR_OTHER;
                    if (*status == VIDEO_DECODER_ERROR_OTHER) logError("avcodec_receive_frame", result);
                    return nullptr;
                }
            }
            invalidCount = 0;
            if (frame->pts == AV_NOPTS_VALUE) frame->pts = frame->best_effort_timestamp;
            // L'image rendue vient d'une entree plus ancienne que le paquet courant : c'est SON
            // horodatage qui dit si elle precede la cible du saut.
            if (frame->pts != AV_NOPTS_VALUE && frame->pts <= decodeOnlyUntil) continue;
            *status = VIDEO_DECODER_SUCCESS;
            return frame;
        }
    }

    void Reset() {
        avcodec_flush_buffers(codecContext);
        ClearFrames();
        draining = false;
        invalidCount = 0;
        decodeOnlyUntil = LLONG_MIN;
        lastInputTime = LLONG_MIN;
    }

    void ClearFrames() {
        pending.clear();
        std::lock_guard<std::mutex> lock(mutex);
        held.clear();
    }

    // ---- Images confiees a un VideoDecoderOutputBuffer (les deux threads) ----

    int Hold(FramePtr frame) {
        std::lock_guard<std::mutex> lock(mutex);
        nextId = nextId == INT_MAX ? 1 : nextId + 1;
        held.push_back({nextId, std::move(frame)});
        return nextId;
    }

    FramePtr Take(int id) {
        std::lock_guard<std::mutex> lock(mutex);
        for (auto it = held.begin(); it != held.end(); ++it) {
            if (it->id != id) continue;
            FramePtr frame = std::move(it->frame);
            held.erase(it);
            return frame;
        }
        return nullptr;
    }

    // decoderPrivate est un int jusqu'a Media3 1.7.x, un long ensuite.
    int GetId(JNIEnv *env, jobject buffer) const {
        return privateIsLong ? static_cast<int>(env->GetLongField(buffer, decoder_private_field))
                             : env->GetIntField(buffer, decoder_private_field);
    }

    void SetId(JNIEnv *env, jobject buffer, int id) const {
        if (privateIsLong) env->SetLongField(buffer, decoder_private_field, id);
        else env->SetIntField(buffer, decoder_private_field, id);
    }

    // ---- Thread de lecture ----

    void ReleaseSurface(JNIEnv *env) {
        if (native_window) {
            SetDataSpace(native_window, kDataSpaceUnknown);
            if (connected_as_cpu) native_window_api_disconnect(native_window, NATIVE_WINDOW_API_CPU);
            ANativeWindow_release(native_window);
        }
        if (surface) env->DeleteGlobalRef(surface);
        native_window = nullptr;
        surface = nullptr;
        connected_as_cpu = false;
        window_width = window_height = window_format = 0;
    }

    bool AcquireSurface(JNIEnv *env, jobject new_surface) {
        // Les references locales JNI ne se comparent pas entre elles d'un appel a l'autre.
        if (surface && env->IsSameObject(surface, new_surface)) return true;
        ReleaseSurface(env);
        native_window = ANativeWindow_fromSurface(env, new_surface);
        if (!native_window) return false;
        surface = env->NewGlobalRef(new_surface);
        if (!surface) ReleaseSurface(env);
        return surface != nullptr;
    }

    // SUCCESS, ou ERROR_INVALID_DATA si ce format de tampon ne convient pas a l'appareil.
    int Draw(JNIEnv *env, const AVFrame *frame, const Target &target, int format) {
        if (window_width != target.width || window_height != target.height || window_format != format) {
            if (ANativeWindow_setBuffersGeometry(native_window, target.width, target.height, format)) {
                return VIDEO_DECODER_ERROR_INVALID_DATA;
            }
            window_width = target.width;
            window_height = target.height;
            window_format = format;
        }
        // Le HDR (BT.2020) est affiche sans conversion ; BT.709 est la matrice la plus proche.
        SetDataSpace(native_window, format == kImageFormatYV12 && !IsBt601(frame) ? kDataSpaceBt709 : kDataSpaceUnknown);
        ANativeWindow_Buffer buffer;
        const int locked = ANativeWindow_lock(native_window, &buffer, nullptr);
        if (locked == kLockNoSurface) {
            ReleaseSurface(env);
            return VIDEO_DECODER_SUCCESS;
        }
        if (locked) return VIDEO_DECODER_ERROR_INVALID_DATA;
        connected_as_cpu = true;

        bool drawn = false;
        auto *bits = static_cast<uint8_t *>(buffer.bits);
        if (bits && buffer.format == format && buffer.width >= target.width && buffer.height >= target.height &&
            buffer.stride >= target.width && buffer.stride <= INT_MAX / 4) {
            if (format == kImageFormatYV12) {
                const int uvStride = (buffer.stride / 2 + 15) & ~15;
                uint8_t *v = bits + static_cast<size_t>(buffer.stride) * buffer.height;
                uint8_t *u = v + static_cast<size_t>(uvStride) * ((buffer.height + 1) / 2);
                drawn = ConvertTo420(frame, target, bits, buffer.stride, u, v, uvStride, surfaceScaler);
            } else {
                uint8_t *const dst[4] = {bits, nullptr, nullptr, nullptr};
                const int strides[4] = {buffer.stride * 4, 0, 0, 0};
                drawn = surfaceScaler.Scale(frame, target.width, target.height, AV_PIX_FMT_RGBA, dst, strides);
            }
        }
        if (!drawn) {
            DiscardLockedBuffer(native_window);
            connected_as_cpu = false;
            window_width = window_height = window_format = 0;
            return VIDEO_DECODER_ERROR_INVALID_DATA;
        }
        // Une Surface detruite entre-temps n'est pas une erreur de lecture.
        const int posted = ANativeWindow_unlockAndPost(native_window);
        if (posted == kLockNoSurface) ReleaseSurface(env);
        return !posted || posted == kLockNoSurface ? VIDEO_DECODER_SUCCESS : VIDEO_DECODER_ERROR_OTHER;
    }

    jfieldID data_field{};
    jfieldID decoder_private_field{};
    bool privateIsLong = false;
    jmethodID init_for_private_frame_method{};
    jmethodID init_for_yuv_frame_method{};
    jmethodID init_method{};

    AVCodecContext *codecContext{};
    AVPacket *packet{};
    std::deque<FramePtr> pending;  // sorties du decodeur, pas encore reclamees par Java
    bool draining = false;
    int invalidCount = 0;
    int64_t decodeOnlyUntil = LLONG_MIN;
    int64_t lastInputTime = LLONG_MIN;
    Scaler yuvScaler;

    struct HeldFrame {
        int id;
        FramePtr frame;
    };
    std::mutex mutex;  // protege held et nextId seulement ; jamais tenu pendant une conversion
    std::vector<HeldFrame> held;
    int nextId = 0;

    ANativeWindow *native_window = nullptr;
    jobject surface = nullptr;
    int window_width = 0;
    int window_height = 0;
    int window_format = 0;
    bool connected_as_cpu = false;
#ifdef NX_FORCE_RGBA  // tests : passe par la voie de secours
    bool rgbaOnly = true;
#else
    bool rgbaOnly = false;
#endif
    Scaler surfaceScaler;
};

JniContext *createVideoContext(JNIEnv *env, const AVCodec *codec, jbyteArray extraData, jint threads) {
    auto context = std::make_unique<JniContext>();
    context->codecContext = avcodec_alloc_context3(codec);
    context->packet = av_packet_alloc();
    AVCodecContext *codecContext = context->codecContext;
    if (!codecContext || !context->packet) {
        LOGE("Failed to allocate context.");
        return nullptr;
    }

    if (extraData) {
        const jsize size = env->GetArrayLength(extraData);
        codecContext->extradata = static_cast<uint8_t *>(av_mallocz(size + AV_INPUT_BUFFER_PADDING_SIZE));
        if (!codecContext->extradata) {
            LOGE("Failed to allocate extradata.");
            return nullptr;
        }
        codecContext->extradata_size = size;
        env->GetByteArrayRegion(extraData, 0, size, reinterpret_cast<jbyte *>(codecContext->extradata));
    }

    codecContext->thread_count = threads;
    codecContext->err_recognition = AV_EF_IGNORE_ERR;
    // Recadrage a gauche exact : sans ce drapeau FFmpeg l'arrondit pour garder l'alignement.
    codecContext->flags |= AV_CODEC_FLAG_UNALIGNED;
    const int result = avcodec_open2(codecContext, codec, nullptr);
    if (result < 0) {
        logError("avcodec_open2", result);
        return nullptr;
    }

    jclass type = env->FindClass("androidx/media3/decoder/VideoDecoderOutputBuffer");
    if (!type) return nullptr;
    context->data_field = env->GetFieldID(type, "data", "Ljava/nio/ByteBuffer;");
    context->init_for_private_frame_method = env->GetMethodID(type, "initForPrivateFrame", "(II)V");
    context->init_for_yuv_frame_method = env->GetMethodID(type, "initForYuvFrame", "(IIIII)Z");
    context->init_method = env->GetMethodID(type, "init", "(JILjava/nio/ByteBuffer;)V");
    if (env->ExceptionCheck()) return nullptr;
    context->decoder_private_field = env->GetFieldID(type, "decoderPrivate", "I");
    if (!context->decoder_private_field) {
        env->ExceptionClear();
        context->decoder_private_field = env->GetFieldID(type, "decoderPrivate", "J");
        context->privateIsLong = true;
    }
    env->DeleteLocalRef(type);
    return env->ExceptionCheck() ? nullptr : context.release();
}

}  // namespace

extern "C"
JNIEXPORT jlong JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegInitialize(
        JNIEnv *env, jobject, jstring codec_name, jbyteArray extra_data, jint threads) {
    const AVCodec *codec = getCodecByName(env, codec_name);
    if (!codec) {
        LOGE("Codec not found.");
        return 0L;
    }
    return reinterpret_cast<jlong>(createVideoContext(env, codec, extra_data, threads));
}

extern "C"
JNIEXPORT jlong JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegReset(JNIEnv *, jobject, jlong jContext) {
    // Appele au premier decodage qui suit flush() : Java a deja rendu toutes les images d'avant.
    auto *const context = reinterpret_cast<JniContext *>(jContext);
    if (!context) {
        LOGE("Tried to reset without a context.");
        return 0L;
    }
    context->Reset();
    return jContext;
}

extern "C"
JNIEXPORT void JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegRelease(JNIEnv *env, jobject, jlong jContext) {
    auto *const context = reinterpret_cast<JniContext *>(jContext);
    if (!context) return;
    context->ReleaseSurface(env);
    delete context;
}

extern "C"
JNIEXPORT jint JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegRenderFrame(
        JNIEnv *env, jobject, jlong jContext, jobject surface, jobject output_buffer, jint, jint) {
    auto *const context = reinterpret_cast<JniContext *>(jContext);
    FramePtr frame = context->Take(context->GetId(env, output_buffer));
    context->SetId(env, output_buffer, 0);
    if (!frame) return VIDEO_DECODER_SUCCESS;  // image d'avant un saut : rien a montrer
    if (!context->AcquireSurface(env, surface)) {
        LOGE("Surface without native window.");
        return VIDEO_DECODER_ERROR_OTHER;
    }

    const Target target = TargetFor(frame.get());
    if (!context->rgbaOnly) {
        const int result = context->Draw(env, frame.get(), target, kImageFormatYV12);
        if (result != VIDEO_DECODER_ERROR_INVALID_DATA) return result;
        LOGE("YV12 surface refused, falling back to RGBA.");
        context->rgbaOnly = true;
    }
    const int result = context->Draw(env, frame.get(), target, WINDOW_FORMAT_RGBA_8888);
    return result == VIDEO_DECODER_SUCCESS ? VIDEO_DECODER_SUCCESS : VIDEO_DECODER_ERROR_OTHER;
}

extern "C"
JNIEXPORT jint JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegSendPacket(
        JNIEnv *env, jobject, jlong jContext, jobject encoded_data, jint length, jlong input_time,
        jboolean skip_non_reference) {
    auto *const context = reinterpret_cast<JniContext *>(jContext);
    if (!encoded_data) return context->SendPacket(nullptr);  // vidange de fin de flux
    context->lastInputTime = input_time;
    // Ecarte avant decodage les images dont aucune autre ne depend.
    context->codecContext->skip_frame = skip_non_reference ? AVDISCARD_NONREF : AVDISCARD_DEFAULT;
    if (length == 0) return VIDEO_DECODER_ERROR_INVALID_DATA;
    auto *data = static_cast<uint8_t *>(env->GetDirectBufferAddress(encoded_data));
    if (!data || length < 0) return VIDEO_DECODER_ERROR_OTHER;

    // Sans AVBufferRef, FFmpeg recopie le paquet compresse en ajoutant son remplissage : le
    // ByteBuffer Java peut donc etre reutilise des le retour.
    AVPacket *packet = context->packet;
    packet->data = data;
    packet->size = length;
    packet->pts = input_time;
    const int result = context->SendPacket(packet);
    av_packet_unref(packet);
    return result;
}

extern "C"
JNIEXPORT jint JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegVideoDecoder_ffmpegReceiveFrame(
        JNIEnv *env, jobject, jlong jContext, jint output_mode, jobject output_buffer, jboolean decode_only) {
    auto *const context = reinterpret_cast<JniContext *>(jContext);
    // Un tampon abandonne sans affichage (image en retard) porte encore son image : la rendre.
    context->Take(context->GetId(env, output_buffer));
    context->SetId(env, output_buffer, 0);

    if (decode_only) context->decodeOnlyUntil = std::max(context->decodeOnlyUntil, context->lastInputTime);
    int status = VIDEO_DECODER_SUCCESS;
    FramePtr frame = context->NextFrame(&status);
    if (!frame) return status;
    if (decode_only) {
        // Java jettera ce tampon quoi qu'il contienne : garder l'image pour l'entree suivante.
        context->pending.push_front(std::move(frame));
        return VIDEO_DECODER_ERROR_INVALID_DATA;
    }

    env->CallVoidMethod(output_buffer, context->init_method, static_cast<jlong>(frame->pts), output_mode, nullptr);
    if (env->ExceptionCheck()) return VIDEO_DECODER_ERROR_OTHER;

    if (output_mode != kOutputModeYuv) {
        env->CallVoidMethod(output_buffer, context->init_for_private_frame_method, frame->width, frame->height);
        if (env->ExceptionCheck()) return VIDEO_DECODER_ERROR_OTHER;
        // Aucune copie : le tampon Java ne porte qu'un numero, l'image reste celle du decodeur.
        context->SetId(env, output_buffer, context->Hold(std::move(frame)));
        return VIDEO_DECODER_SUCCESS;
    }

    // Sortie YUV (VideoDecoderGLSurfaceView) : Media3 attend du 4:2:0 planaire 8 bits.
    const Target target = TargetFor(frame.get());
    const int yStride = (target.width + 31) & ~31;
    const int uvStride = yStride / 2;
    const jboolean ready = env->CallBooleanMethod(output_buffer, context->init_for_yuv_frame_method,
                                                  target.width, target.height, yStride, uvStride, 0);
    if (env->ExceptionCheck() || !ready) return VIDEO_DECODER_ERROR_OTHER;
    jobject data_object = env->GetObjectField(output_buffer, context->data_field);
    auto *y = static_cast<uint8_t *>(env->GetDirectBufferAddress(data_object));
    env->DeleteLocalRef(data_object);
    if (!y) return VIDEO_DECODER_ERROR_OTHER;
    uint8_t *u = y + static_cast<size_t>(yStride) * target.height;
    uint8_t *v = u + static_cast<size_t>(uvStride) * (target.height / 2);
    return ConvertTo420(frame.get(), target, y, yStride, u, v, uvStride, context->yuvScaler)
           ? VIDEO_DECODER_SUCCESS : VIDEO_DECODER_ERROR_OTHER;
}
