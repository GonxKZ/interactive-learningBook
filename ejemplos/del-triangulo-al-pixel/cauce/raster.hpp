#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

// Un vértice que ya está en la pantalla. x e y van en 1/256 de píxel.
struct Esquina {
    std::int64_t x, y;
    double z, w;
};
struct Trozo {  // un píxel cubierto, con lo que pesa cada vértice en él
    int columna, fila;
    std::array<double, 3> peso;
};

// region: arista
// Positivo si p está a la izquierda de la flecha que va de a hasta b.
inline std::int64_t arista(Esquina a, Esquina b, std::int64_t px,
                           std::int64_t py) {
    return (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
}
// endregion

// region: regla
// ¿Es suyo el punto que cae justo encima? Solo en un lado de los dos.
inline bool suyo(Esquina a, Esquina b) {
    const bool izquierda = b.y < a.y;
    const bool arriba = b.y == a.y && b.x < a.x;
    return izquierda || arriba;
}
// endregion

enum class Regla { Una, Nadie, Los_dos };

// Llama a `hacer` con cada píxel del triángulo. Los vértices van en
// sentido contrario a las agujas del reloj, con la y hacia arriba.
template <typename Hacer>
void rellenar(std::array<Esquina, 3> t, int ancho, int alto, Hacer hacer,
              Regla regla = Regla::Una) {
    const auto [a, b, c] = t;
    const std::int64_t doble = arista(a, b, c.x, c.y);
    if (doble <= 0) return;
    const auto [izq, der] = std::minmax({a.x, b.x, c.x});
    const auto [aba, arr] = std::minmax({a.y, b.y, c.y});
    const int c0 = std::max(0, int(izq >> 8)), c1 = std::min(ancho - 1, int(der >> 8));
    const int f0 = std::max(0, int(aba >> 8)), f1 = std::min(alto - 1, int(arr >> 8));
    const auto dentro = [regla](std::int64_t e, bool es_suyo) {
        return e > 0 || (e == 0 && regla != Regla::Nadie && (regla == Regla::Los_dos || es_suyo));
    };
    for (int f = f0; f <= f1; ++f)
        for (int k = c0; k <= c1; ++k) {
            // region: pixel
            const std::int64_t px = k * 256 + 128, py = f * 256 + 128;
            const std::int64_t ea = arista(b, c, px, py);
            const std::int64_t eb = arista(c, a, px, py);
            const std::int64_t ec = arista(a, b, px, py);
            if (!dentro(ea, suyo(b, c)) || !dentro(eb, suyo(c, a)) ||
                !dentro(ec, suyo(a, b)))
                continue;
            const double todo = double(doble);  // ea + eb + ec
            hacer(Trozo{k, f, {ea / todo, eb / todo, ec / todo}});
            // endregion
        }
}
