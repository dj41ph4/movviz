#pragma once

#include <android/log.h>
#include <jni.h>

extern "C" {
#include <libavcodec/avcodec.h>
}

#define LOG_TAG "ffmpeg_jni"
#define LOGE(...) ((void)__android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__))

void releaseContext(AVCodecContext *context);

// nullptr si ce decodeur n'est pas compile.
const AVCodec *getCodecByName(JNIEnv *env, jstring codecName);

void logError(const char *functionName, int errorNumber);
