// Un puerto con dos grúas y sus contenedores, como un árbol de piezas. Cada
// una dice dónde está respecto a la que la lleva.
#pragma once
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

struct Matriz {
    std::array<float, 16> m{1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
};
inline long productos = 0;

[[gnu::noinline]] inline Matriz por(const Matriz& a, const Matriz& b) {
    ++productos;
    Matriz r;
    for (int f = 0; f < 4; ++f)
        for (int c = 0; c < 4; ++c) {
            float s = 0;
            for (int k = 0; k < 4; ++k) s += a.m[f * 4 + k] * b.m[k * 4 + c];
            r.m[f * 4 + c] = s;
        }
    return r;
}
inline Matriz lleva(float x, float y, float z) {
    Matriz r;
    r.m[3] = x, r.m[7] = y, r.m[11] = z;
    return r;
}
inline Matriz gira(float angulo) {  // alrededor de la vertical
    Matriz r;
    r.m[0] = r.m[10] = std::cos(angulo);
    r.m[2] = std::sin(angulo), r.m[8] = -r.m[2];
    return r;
}

// region: pieza
struct Pieza {
    int de = -1;  // quién la lleva
    Matriz suya;  // dónde está respecto a él
    std::vector<int> lleva;

    Matriz mundo;       // dónde está de verdad
    bool sucia = true;  // si `mundo` ya no vale
};
using Puerto = std::vector<Pieza>;
// endregion

// region: marca
void ensucia(Puerto& p, int cual) {
    if (p[cual].sucia) return;  // y entonces lo que lleva también lo está
    p[cual].sucia = true;
    for (const int otra : p[cual].lleva) ensucia(p, otra);
}
void mueve(Puerto& p, int cual, const Matriz& suya) {
    p[cual].suya = suya;
    ensucia(p, cual);
}
// endregion

// region: pide
const Matriz& mundo(Puerto& p, int cual) {
    Pieza& esta = p[cual];
    if (esta.sucia) {
        esta.mundo =
            esta.de < 0 ? esta.suya : por(mundo(p, esta.de), esta.suya);
        esta.sucia = false;
    }
    return esta.mundo;
}
// endregion

inline int cuelga(Puerto& p, int de, const Matriz& suya) {
    const int nueva = int(p.size());
    p.push_back({.de = de, .suya = suya, .lleva = {}, .mundo = {}, .sucia = true});
    if (de >= 0) p[de].lleva.push_back(nueva);
    return nueva;
}

// El suelo, dos grúas de cinco piezas (torre, brazo, carro, cable y gancho),
// un contenedor en cada gancho y 37 en el suelo. Son 50.
inline Puerto monta() {
    Puerto p;
    const int suelo = cuelga(p, -1, {});
    for (int g = 0; g < 2; ++g) {
        int de = suelo;
        for (int i = 0; i < 6; ++i)
            de = cuelga(p, de, lleva(float(g) * 40, 5, float(i)));
    }
    for (int i = 0; i < 37; ++i) cuelga(p, suelo, lleva(float(i), 0, 20));
    return p;
}
