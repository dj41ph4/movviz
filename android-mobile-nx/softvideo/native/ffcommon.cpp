#include "ffcommon.h"

#include <libavcodec/version.h>

void releaseContext(AVCodecContext *context) {
    avcodec_free_context(&context);  // libere aussi extradata
}

const AVCodec *getCodecByName(JNIEnv *env, jstring codecName) {
    if (!codecName) return nullptr;
    const char *name = env->GetStringUTFChars(codecName, nullptr);
    if (!name) return nullptr;
    const AVCodec *codec = avcodec_find_decoder_by_name(name);
    env->ReleaseStringUTFChars(codecName, name);
    return codec;
}

void logError(const char *functionName, int errorNumber) {
    char buffer[AV_ERROR_MAX_STRING_SIZE] = {};
    av_strerror(errorNumber, buffer, sizeof(buffer));
    LOGE("Error in %s: %s", functionName, buffer);
}

jint JNI_OnLoad(JavaVM *, void *) { return JNI_VERSION_1_6; }

extern "C" JNIEXPORT jstring JNICALL
Java_io_github_anilbeesetti_nextlib_media3ext_ffdecoder_FfmpegLibrary_ffmpegGetVersion(JNIEnv *env, jclass) {
    return env->NewStringUTF(LIBAVCODEC_IDENT);
}
