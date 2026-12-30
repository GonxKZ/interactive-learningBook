#include "motor.h"
#include <string.h>

float caida(const struct ajustes *a, size_t mide, float segundos) {
    struct ajustes mios = {};
    if (mide > sizeof mios) mide = sizeof mios;
    memcpy(&mios, a, mide);  // lo que falte se queda a 0
    float tira = mios.gravedad - mios.viento;
    return tira * segundos * segundos / 2;
}
