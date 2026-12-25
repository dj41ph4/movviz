#include "frame_convert.h"

#include <algorithm>
#include <cstring>

#if defined(__ARM_NEON)
#include <arm_neon.h>
#endif

namespace nxconv {
namespace {

// Matrice de Bayer 8x8, valeurs 0..63.
constexpr uint8_t kBayer[8][8] = {
        {0, 32, 8, 40, 2, 34, 10, 42},   {48, 16, 56, 24, 50, 18, 58, 26},
        {12, 44, 4, 36, 14, 46, 6, 38},  {60, 28, 52, 20, 62, 30, 54, 22},
        {3, 35, 11, 43, 1, 33, 9, 41},   {51, 19, 59, 27, 49, 17, 57, 25},
        {15, 47, 7, 39, 13, 45, 5, 37},  {63, 31, 55, 23, 61, 29, 53, 21}};

// Ajout avant decalage, pour 8 colonnes. 0 <= bias < 2^shift.
void MakeBias(uint16_t bias[8], int y, int depth, int shift) {
    for (int x = 0; x < 8; x++) {
        const unsigned b = kBayer[y & 7][x];
        bias[x] = static_cast<uint16_t>(
                shift == 0 ? 0u : depth == 8 ? 1u << (shift - 1)
                : shift >= 6 ? b << (shift - 6) : b >> (6 - shift));
    }
}

// Jusqu'a 12 bits en 2:1 (decalage 6), la somme tient sur 16 bits : blocs de 8 que le
// compilateur sait vectoriser (x86_64).
constexpr int kMaxShift16 = 6;

template <typename T>
void Row1C(uint8_t *dst, const T *s, int from, int to, const uint16_t bias[8], int shift) {
    int x = from;  // toujours multiple de 8
    if (shift <= kMaxShift16) {
        for (; x + 8 <= to; x += 8) {
            for (int i = 0; i < 8; i++) {
                const auto v = static_cast<uint16_t>(static_cast<uint16_t>(s[x + i] + bias[i]) >> shift);
                dst[x + i] = static_cast<uint8_t>(v > 255 ? 255 : v);
            }
        }
    }
    for (; x < to; x++) {
        const uint32_t v = (static_cast<uint32_t>(s[x]) + bias[x & 7]) >> shift;
        dst[x] = static_cast<uint8_t>(v > 255 ? 255 : v);
    }
}

template <typename T>
void Row2C(uint8_t *dst, const T *a, const T *b, int from, int to, const uint16_t bias[8], int shift) {
    int x = from;
    if (shift <= kMaxShift16) {
        for (; x + 8 <= to; x += 8) {
            const T *p = a + 2 * x, *q = b + 2 * x;
            for (int i = 0; i < 8; i++) {
                const auto v = static_cast<uint16_t>(
                        static_cast<uint16_t>(p[2 * i] + p[2 * i + 1] + q[2 * i] + q[2 * i + 1] + bias[i]) >> shift);
                dst[x + i] = static_cast<uint8_t>(v > 255 ? 255 : v);
            }
        }
    }
    for (; x < to; x++) {
        const uint32_t v = (static_cast<uint32_t>(a[2 * x]) + a[2 * x + 1] + b[2 * x] + b[2 * x + 1] +
                            bias[x & 7]) >> shift;
        dst[x] = static_cast<uint8_t>(v > 255 ? 255 : v);
    }
}

#if defined(__ARM_NEON)

inline uint16x8_t PairAdd(uint16x8_t lo, uint16x8_t hi) {
#if defined(__aarch64__)
    return vpaddq_u16(lo, hi);
#else
    return vcombine_u16(vpadd_u16(vget_low_u16(lo), vget_high_u16(lo)),
                        vpadd_u16(vget_low_u16(hi), vget_high_u16(hi)));
#endif
}

// Chaque variante rend le nombre de pixels de sortie faits ; la fin de ligne reste au C.
template <int kShift>
int Row1Neon(uint8_t *dst, const uint16_t *s, int count, const uint16_t bias[8]) {
    const uint16x8_t d = vld1q_u16(bias);
    int x = 0;
    for (; x + 32 <= count; x += 32) {
        const uint16x8_t v0 = vld1q_u16(s + x), v1 = vld1q_u16(s + x + 8);
        const uint16x8_t v2 = vld1q_u16(s + x + 16), v3 = vld1q_u16(s + x + 24);
        const uint8x16_t lo = vcombine_u8(vqshrn_n_u16(vaddq_u16(v0, d), kShift),
                                          vqshrn_n_u16(vaddq_u16(v1, d), kShift));
        const uint8x16_t hi = vcombine_u8(vqshrn_n_u16(vaddq_u16(v2, d), kShift),
                                          vqshrn_n_u16(vaddq_u16(v3, d), kShift));
        vst1q_u8(dst + x, lo);
        vst1q_u8(dst + x + 16, hi);
    }
    for (; x + 8 <= count; x += 8) {
        vst1_u8(dst + x, vqshrn_n_u16(vaddq_u16(vld1q_u16(s + x), d), kShift));
    }
    return x;
}

template <int kShift>
int Row2Neon(uint8_t *dst, const uint16_t *a, const uint16_t *b, int count, const uint16_t bias[8]) {
    const uint16x8_t d = vld1q_u16(bias);
    int x = 0;
    for (; x + 16 <= count; x += 16) {
        const uint16_t *p = a + 2 * x, *q = b + 2 * x;
        const uint16x8_t s0 = vaddq_u16(vld1q_u16(p), vld1q_u16(q));
        const uint16x8_t s1 = vaddq_u16(vld1q_u16(p + 8), vld1q_u16(q + 8));
        const uint16x8_t s2 = vaddq_u16(vld1q_u16(p + 16), vld1q_u16(q + 16));
        const uint16x8_t s3 = vaddq_u16(vld1q_u16(p + 24), vld1q_u16(q + 24));
        vst1q_u8(dst + x, vcombine_u8(vqshrn_n_u16(vaddq_u16(PairAdd(s0, s1), d), kShift),
                                      vqshrn_n_u16(vaddq_u16(PairAdd(s2, s3), d), kShift)));
    }
    for (; x + 8 <= count; x += 8) {
        const uint16_t *p = a + 2 * x, *q = b + 2 * x;
        const uint16x8_t s0 = vaddq_u16(vld1q_u16(p), vld1q_u16(q));
        const uint16x8_t s1 = vaddq_u16(vld1q_u16(p + 8), vld1q_u16(q + 8));
        vst1_u8(dst + x, vqshrn_n_u16(vaddq_u16(PairAdd(s0, s1), d), kShift));
    }
    return x;
}

// 8 bits, 2:1. La trame vaut 2 partout : c'est l'arrondi de vrshrn.
int Row2Neon8(uint8_t *dst, const uint8_t *a, const uint8_t *b, int count) {
    int x = 0;
    for (; x + 16 <= count; x += 16) {
        const uint16x8_t lo = vpadalq_u8(vpaddlq_u8(vld1q_u8(a + 2 * x)), vld1q_u8(b + 2 * x));
        const uint16x8_t hi = vpadalq_u8(vpaddlq_u8(vld1q_u8(a + 2 * x + 16)), vld1q_u8(b + 2 * x + 16));
        vst1q_u8(dst + x, vcombine_u8(vrshrn_n_u16(lo, 2), vrshrn_n_u16(hi, 2)));
    }
    return x;
}
#endif  // __ARM_NEON

void Row1(uint8_t *dst, const uint8_t *s, int to, const uint16_t *, int, int, bool) {
    memcpy(dst, s, static_cast<size_t>(to));
}

void Row1(uint8_t *dst, const uint16_t *s, int to, const uint16_t *bias, int shift, int depth, bool simd) {
    int x = 0;
#if defined(__ARM_NEON)
    if (simd && depth == 10) x = Row1Neon<2>(dst, s, to, bias);
    if (simd && depth == 12) x = Row1Neon<4>(dst, s, to, bias);
#endif
    (void) depth; (void) simd;
    Row1C(dst, s, x, to, bias, shift);
}

void Row2(uint8_t *dst, const uint8_t *a, const uint8_t *b, int to, const uint16_t *bias, int shift, int,
          bool simd) {
    int x = 0;
#if defined(__ARM_NEON)
    if (simd) x = Row2Neon8(dst, a, b, to);
#endif
    (void) simd;
    Row2C(dst, a, b, x, to, bias, shift);
}

void Row2(uint8_t *dst, const uint16_t *a, const uint16_t *b, int to, const uint16_t *bias, int shift,
          int depth, bool simd) {
    int x = 0;
#if defined(__ARM_NEON)
    if (simd && depth == 10) x = Row2Neon<4>(dst, a, b, to, bias);
    if (simd && depth == 12) x = Row2Neon<6>(dst, a, b, to, bias);
#endif
    (void) depth; (void) simd;
    Row2C(dst, a, b, x, to, bias, shift);
}

template <typename T>
void Convert(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH, const Plane &src, int depth, bool half,
             bool simd) {
    if (dstW <= 0 || dstH <= 0 || src.width <= 0 || src.height <= 0) return;
    const int shift = depth - 8 + (half ? 2 : 0);
    const int lastX = src.width - 1, lastY = src.height - 1;
    // Pixels de sortie dont toute l'entree existe ; au-dela, le bord est repete.
    const int inner = std::min(dstW, half ? src.width / 2 : src.width);
    uint16_t bias[8];
    for (int y = 0; y < dstH; y++, dst += dstStride) {
        MakeBias(bias, y, depth, shift);
        const auto row = [&](int line) {
            return reinterpret_cast<const T *>(src.data + src.stride * std::min(line, lastY));
        };
        const T *a = row(half ? 2 * y : y);
        const T *b = half ? row(2 * y + 1) : a;
        if (half) Row2(dst, a, b, inner, bias, shift, depth, simd);
        else Row1(dst, a, inner, bias, shift, depth, simd);
        for (int x = inner; x < dstW; x++) {
            const int x0 = std::min(half ? 2 * x : x, lastX), x1 = std::min(2 * x + 1, lastX);
            uint32_t v = a[x0];
            if (half) v += static_cast<uint32_t>(a[x1]) + b[x0] + b[x1];
            v = (v + bias[x & 7]) >> shift;
            dst[x] = static_cast<uint8_t>(v > 255 ? 255 : v);
        }
    }
}

void Dispatch(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH, const Plane &src, int depth, bool half,
              bool simd) {
    if (depth == 8) Convert<uint8_t>(dst, dstStride, dstW, dstH, src, depth, half, simd);
    else Convert<uint16_t>(dst, dstStride, dstW, dstH, src, depth, half, simd);
}

}  // namespace

void ConvertPlane(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH, const Plane &src, int depth, bool half) {
    Dispatch(dst, dstStride, dstW, dstH, src, depth, half, true);
}

void ConvertPlaneC(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH, const Plane &src, int depth, bool half) {
    Dispatch(dst, dstStride, dstW, dstH, src, depth, half, false);
}

bool HasNeon() {
#if defined(__ARM_NEON)
    return true;
#else
    return false;
#endif
}

}  // namespace nxconv
