// La misma escena en un array. El padre va siempre antes que sus hijos.
#pragma once
#include <vector>

// region: plana
struct Pieza {
    int padre;  // su sitio en el array, o -1
    int x, y;
    bool dibujo;
};

inline long coloca(std::vector<Pieza>& escena) {
    long suma = 0;
    for (Pieza& p : escena) {  // aquí x, y pasan a ser las de la pantalla
        if (p.padre >= 0) {
            p.x += escena[p.padre].x;
            p.y += escena[p.padre].y;
        }
        if (p.dibujo) suma += 3L * p.x + p.y;
    }
    return suma;
}
// endregion
