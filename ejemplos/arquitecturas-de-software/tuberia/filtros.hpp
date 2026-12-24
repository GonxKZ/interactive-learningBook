#pragma once
#include <algorithm>
#include <vector>

struct Vec {
    float x, y;
};

// Cien mil puntos dentro de un cuadrado, siempre los mismos.
inline Vec genera(int i) {
    return {float(i * 7919LL % 100'003) / 1000, float(i * 104'729LL % 100'003) / 1000};
}
// region: gira
inline Vec gira(Vec p) {
    return {p.x * 0.8f - p.y * 0.6f, p.x * 0.6f + p.y * 0.8f};
}
// endregion
struct Caja {
    float x0 = 1e9f, y0 = 1e9f, x1 = -1e9f, y1 = -1e9f;
    void mete(Vec p) {
        x0 = std::min(x0, p.x), y0 = std::min(y0, p.y);
        x1 = std::max(x1, p.x), y1 = std::max(y1, p.y);
    }
};
