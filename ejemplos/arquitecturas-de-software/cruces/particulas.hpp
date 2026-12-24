#pragma once
#include <cstdint>
#include <random>
#include <vector>

struct Vec {
    float x, y;
};

inline std::vector<Vec> mil_particulas() {
    std::mt19937 azar{7};
    std::vector<Vec> p(1000);
    for (Vec& v : p) v = {azar() % 32'000 / 1000.0f, azar() % 32'000 / 1000.0f};
    return p;
}

inline Vec fuerza(Vec a, Vec b) {
    float dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
    if (d2 >= 1) return {0, 0};
    return {dx * (1 - d2), dy * (1 - d2)};
}
