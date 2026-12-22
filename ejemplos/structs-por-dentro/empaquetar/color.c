#include "color.h"

struct color aclarar(const struct color *original) {
    struct color claro = *original;
    for (int i = 0; i < 4; i++) claro.rgba[i] *= 2;
    return claro;
}
