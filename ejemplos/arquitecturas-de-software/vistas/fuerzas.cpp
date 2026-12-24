#include "fuerzas.hpp"

Vec fuerza(Vec a, Vec b) {
    float dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
    if (d2 >= 1) return {0, 0};
    return {dx * (1 - d2), dy * (1 - d2)};
}
