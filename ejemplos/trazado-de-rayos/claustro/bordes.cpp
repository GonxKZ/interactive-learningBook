// Rayos que van a dar justo donde se juntan dos cosas.
#include <print>

#include "arbol.hpp"

// region: volumen
// De qué lado de una arista pasa el rayo. Al darle la vuelta a la arista
// sale el mismo número con el signo cambiado, hasta el último bit.
inline float lado(V d, V p, V q) { return punto(d, cruz(p, q)); }

inline bool dentro(const Rayo& r, const Triangulo& t) {
    const V a = t.a - r.origen, b = t.b - r.origen, c = t.c - r.origen;
    const float u = lado(r.hacia, c, b), v = lado(r.hacia, a, c),
                w = lado(r.hacia, b, a);
    return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
}
// endregion

// La prueba de la caja, con los dos números cambiados de sitio en max y min.
bool toca_mal(const Caja& c, const Rayo& r, const Listo& l) {
    float entra = r.desde, sale = r.hasta;
    for (int k = 0; k < 3; ++k) {
        const float a = (c.menor[k] - r.origen[k]) * l.inversa[k];
        const float b = (c.mayor[k] - r.origen[k]) * l.inversa[k];
        entra = std::max(l.atras[k] ? b : a, entra);
        sale = std::min((l.atras[k] ? a : b) * HOLGURA, sale);
    }
    return entra <= sale;
}

int main() {
    const Caja cubo{{0, 0, 0}, {1, 1, 1}};
    const Rayo roza{{-1, 0.5F, 0}, {1, 0, 0}};  // va por la cara de z = 0
    std::println("un rayo que va por una cara: {}, y al revés, {}", toca(cubo, roza, Listo{roza}) ? "la toca" : "no la toca",
                 toca_mal(cubo, roza, Listo{roza}) ? "la toca" : "no la toca");

    std::mt19937 azar{23};
    std::uniform_real_distribution<float> uno{0, 1};
    const auto lugar = [&](float mide) { return V{(uno(azar) - 0.5F) * mide, (uno(azar) - 0.5F) * mide, (uno(azar) - 0.5F) * mide}; };

    int rayos = 0, entre = 0, por_lados = 0;
    while (rayos < 1000000) {
        // Dos triángulos con una arista en común, y un rayo hacia ella.
        const V a = lugar(10), b = lugar(10), c = lugar(10), d = a + b - c + lugar(1);
        const V ojo = lugar(40), blanco = a + (b - a) * uno(azar);
        const Rayo r{ojo, unidad(blanco - ojo)};
        const Triangulo este{a, b, c}, otro{b, a, d};
        // Solo si se ven los dos por la misma cara. En un pico pasaría de largo.
        const bool cara = punto(cruz(b - a, c - a), r.hacia) > 0;
        if (cara != (punto(cruz(a - b, d - b), r.hacia) > 0)) continue;
        ++rayos;
        entre += cruza(r, este) == INFINITO && cruza(r, otro) == INFINITO;
        por_lados += !dentro(r, este) && !dentro(r, otro);
    }
    std::println("{} rayos a la arista que comparten dos triángulos", rayos);
    std::println("con la cuenta de antes se cuelan {}", entre);
    std::println("mirando de qué lado pasa de cada arista, {}", por_lados);
}
