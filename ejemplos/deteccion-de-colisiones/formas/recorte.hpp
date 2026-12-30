#pragma once
#include "ejes.hpp"

struct Contacto {
    Vec2 donde;
    double metido;
    // Los dos bordes que se cruzan ahí. Del 0 al 3 son de la caja de
    // referencia, y del 4 al 7, de la otra.
    int borde1, borde2;
};

struct Variedad {
    Vec2 normal;   // sale de la caja que pone la cara de referencia
    bool alReves;  // si esa caja es la segunda
    std::vector<Contacto> puntos;
};

// region: recortar
// Quita de `cara` lo que se sale por el borde `borde` de la otra caja.
inline void recortar(std::vector<Contacto>& cara, Vec2 n, double tope,
                     int borde) {
    const double d0 = punto(n, cara[0].donde) - tope;
    const double d1 = punto(n, cara[1].donde) - tope;
    if (d0 > 0 && d1 > 0) {
        cara.clear();
    } else if (d0 > 0 || d1 > 0) {
        const Vec2 entera = cara[1].donde - cara[0].donde;
        const Vec2 corte = cara[0].donde + d0 / (d0 - d1) * entera;
        // El punto cortado es donde se cruzan los bordes de las dos cajas.
        if (d0 > 0)
            cara[0] = {corte, 0, borde, cara[0].borde2};
        else
            cara[1] = {corte, 0, borde, cara[1].borde1};
    }
}
// endregion

inline Variedad tocar(const Poligono& a, const Poligono& b, double ventaja) {
    const Hueco x = mejorCara(a, b, ventaja), y = mejorCara(b, a, ventaja);
    if (x.cuanto > 0 || y.cuanto > 0) return {{0, 0}, false, {}};
    // region: cual
    // Los huecos son negativos, y el mayor es el que menos hay que deshacer.
    const bool alReves = y.cuanto > x.cuanto + ventaja;
    // endregion
    const Poligono& ref = alReves ? b : a;
    const Poligono& otra = alReves ? a : b;
    const Hueco h = alReves ? y : x;
    const int n = static_cast<int>(ref.size());

    // La cara de la otra que mira más de frente.
    int j = 0;
    double menor = INFINITY;
    for (int i = 0; i < n; ++i) {
        const Vec2 lado = otra[static_cast<std::size_t>((i + 1) % n)] -
                          otra[static_cast<std::size_t>(i)];
        const double p = punto({lado.y, -lado.x}, h.normal) / largo(lado);
        if (p < menor) menor = p, j = i;
    }
    // region: clip
    // Cada esquina es donde se cruzan dos bordes de su caja.
    const Vec2 una = otra[static_cast<std::size_t>(j)];
    const Vec2 dos = otra[static_cast<std::size_t>((j + 1) % n)];
    std::vector<Contacto> cara{{una, 0, 4 + (j + n - 1) % n, 4 + j},
                               {dos, 0, 4 + j, 4 + (j + 1) % n}};
    const int i = static_cast<int>(h.cara);
    const Vec2 p = ref[h.cara], q = ref[(h.cara + 1) % ref.size()];
    const Vec2 u = (1 / largo(q - p)) * (q - p);
    recortar(cara, Vec2{} - u, -punto(u, p), (i + n - 1) % n);
    if (cara.size() == 2) recortar(cara, u, punto(u, q), (i + 1) % n);
    Variedad v{h.normal, alReves, {}};
    for (Contacto& c : cara) {
        c.metido = -punto(h.normal, c.donde - p);
        if (c.metido >= 0) v.puntos.push_back(c);
    }
    // endregion
    return v;
}
