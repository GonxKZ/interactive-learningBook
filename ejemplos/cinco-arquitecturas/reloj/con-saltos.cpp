#include "humo.hpp"

// region: rebota
static void rebota(float& x, float& v, float lado) {
    if (x < 0) x = -x, v = -v * REBOTA;
    if (x > lado) x = (lado + lado) - x, v = -v * REBOTA;
}
// endregion

// region: mueve
void con_saltos(Humo h, float lado) {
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
// endregion
