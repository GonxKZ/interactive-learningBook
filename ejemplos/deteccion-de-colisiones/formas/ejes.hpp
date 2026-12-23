#pragma once
#include "plano.hpp"

// region: ejes
struct Hueco {
    double cuanto;  // positivo si hay sitio entre los dos
    std::size_t cara;
    Vec2 normal;
};

// Para cada cara de `a`, la esquina de `b` que más se mete por detrás. Se
// queda con la cara que deja más hueco. Para cambiar de cara, la nueva tiene
// que ganar por más de `ventaja`.
inline Hueco mejorCara(const Poligono& a, const Poligono& b,
                       double ventaja = 0) {
    Hueco mejor{-INFINITY, 0, {0, 0}};
    for (std::size_t i = 0; i < a.size(); ++i) {
        const Vec2 lado = a[(i + 1) % a.size()] - a[i];
        const Vec2 n = (1 / largo(lado)) * Vec2{lado.y, -lado.x};
        double hueco = INFINITY;
        for (const Vec2 p : b) hueco = std::min(hueco, punto(n, p - a[i]));
        if (hueco > mejor.cuanto + ventaja) mejor = {hueco, i, n};
    }
    return mejor;
}
// endregion
