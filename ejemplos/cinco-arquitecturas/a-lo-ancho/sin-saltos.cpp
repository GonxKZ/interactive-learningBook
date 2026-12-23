#include "humo.hpp"

// region: rebota
static void rebota(float& x, float& v, float lado) {
    const float en_cero = -v * REBOTA;
    const float x1 = x < 0 ? -x : x;
    const float v1 = x < 0 ? en_cero : v;
    const float vuelta = (lado + lado) - x1, en_lado = -v1 * REBOTA;
    x = x1 > lado ? vuelta : x1;
    v = x1 > lado ? en_lado : v1;
}
// endregion

void sin_saltos(Humo h, float lado) {
    const auto [n, x, y, vx, vy] = h;
    for (std::size_t i = 0; i < n; ++i) {
        vx[i] = vx[i] * FRENA;
        vy[i] = (vy[i] + SUBE * DT) * FRENA;
        x[i] += vx[i] * DT;
        y[i] += vy[i] * DT;
        rebota(x[i], vx[i], lado);
        rebota(y[i], vy[i], lado);
    }
}
