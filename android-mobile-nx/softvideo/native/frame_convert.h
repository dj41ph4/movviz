// Conversion d'un plan 8..16 bits vers 8 bits, en une passe, avec reduction 2:1 optionnelle.
// Aucune dependance (ni FFmpeg, ni JNI) : testable seul.
#pragma once
#include <cstddef>
#include <cstdint>

namespace nxconv {

struct Plane {
    const uint8_t *data;
    ptrdiff_t stride;  // octets
    int width;         // echantillons reellement valides
    int height;
};

// Contrat (identique au bit pres pour NEON et C) :
//   1:1  v = s(x, y)
//   2:1  v = s(2x,2y) + s(2x+1,2y) + s(2x,2y+1) + s(2x+1,2y+1)
//   sortie = min(255, (v + trame(x&7, y&7)) >> decalage) ; trame ordonnee 8x8
//   (simple arrondi au plus proche quand la source est deja en 8 bits).
// Hors de l'image source, s() repete le dernier pixel : dst peut donc etre arrondi au pair
// superieur. Aucune lecture hors de [0,width)x[0,height), aucune ecriture hors de dstW x dstH.
// `depth` : 8 a 16 (2 octets par echantillon au-dela de 8). Les echantillons doivent etre
// inferieurs a 2^depth, ce que tous les decodeurs FFmpeg garantissent.
void ConvertPlane(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH,
                  const Plane &src, int depth, bool half);

// Meme chose, toujours en C : reference des tests.
void ConvertPlaneC(uint8_t *dst, ptrdiff_t dstStride, int dstW, int dstH,
                   const Plane &src, int depth, bool half);

bool HasNeon();

}  // namespace nxconv
