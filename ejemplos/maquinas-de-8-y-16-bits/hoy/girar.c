#include <stdint.h>

enum { PUNTOS = 1024 };

void en_float(float x[PUNTOS], const float y[PUNTOS], float c, float s) {
    for (int i = 0; i < PUNTOS; i++) x[i] = x[i] * c - y[i] * s;
}

void en_fija(int32_t x[PUNTOS], const int32_t y[PUNTOS], int32_t c,
             int32_t s) {
    for (int i = 0; i < PUNTOS; i++)
        x[i] = (int32_t)(((int64_t)x[i] * c - (int64_t)y[i] * s) >> 16);
}
