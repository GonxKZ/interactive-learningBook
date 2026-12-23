#include "motor.h"

float caida(const struct ajustes *a, size_t mide, float segundos) {
    if (mide < sizeof *a) return 0;
    return a->gravedad * segundos * segundos / 2;
}
