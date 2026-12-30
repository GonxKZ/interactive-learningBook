// Una malla que se deshace arista a arista y se rehace sin perder nada.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <limits>
#include <map>
#include <set>
#include <vector>

struct Punto {
    float x, y, z;
    bool operator==(const Punto&) const = default;
};
inline Punto resta(Punto a, Punto b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline Punto suma(Punto a, Punto b, float k = 1) { return {a.x + k * b.x, a.y + k * b.y, a.z + k * b.z}; }
inline float escalar(Punto a, Punto b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Punto vectorial(Punto a, Punto b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}

using Triangulo = std::array<int, 3>;  // en sentido contrario al reloj

struct Malla {
    std::vector<Punto> puntos;
    std::vector<Triangulo> triangulos;
    std::size_t bytes() const {
        return puntos.size() * sizeof(Punto) + triangulos.size() * sizeof(Triangulo);
    }
};

// region: division
// Lo que hace falta para partir en dos el vértice `s`.
struct Division {
    int s, izquierda, derecha;
    Punto de_s, del_nuevo;  // dónde quedan los dos
};
// endregion

// region: gira
// Los triángulos de alrededor de `s` van en corro. En el que sigue a
// cada vecino está el vecino siguiente.
inline std::map<int, std::pair<int, std::size_t>> corro(
    const Malla& m, const std::vector<std::vector<std::size_t>>& de, int s) {
    std::map<int, std::pair<int, std::size_t>> siguiente;
    for (std::size_t t : de[s]) {
        const Triangulo& f = m.triangulos[t];
        for (std::size_t i = 0; i < 3; ++i)
            if (f[i] == s)
                siguiente[f[(i + 1) % 3]] = {f[(i + 2) % 3], t};
    }
    return siguiente;
}
// endregion
