// La misma escena en un array. El padre va siempre antes que sus hijos.
#pragma once
#include <vector>

// region: plana
struct Pieza {
    int padre;  // su sitio en el array, o -1
    int x, y;   // respecto al padre
    bool dibujo;
};
struct Punto {
    int x, y;
};

inline long coloca(const std::vector<Pieza>& escena,
                   std::vector<Punto>& en_pantalla) {
    long suma = 0;
    en_pantalla.resize(escena.size());
    for (std::size_t i = 0; i < escena.size(); ++i) {
        const Pieza& p = escena[i];
        Punto aqui{p.x, p.y};
        if (p.padre >= 0) {
            aqui.x += en_pantalla[p.padre].x;
            aqui.y += en_pantalla[p.padre].y;
        }
        en_pantalla[i] = aqui;
        if (p.dibujo) suma += 3L * aqui.x + aqui.y;
    }
    return suma;
}
// endregion
