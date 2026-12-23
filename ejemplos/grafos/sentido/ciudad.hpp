#pragma once
#include <algorithm>
#include <numeric>
#include <random>

#include "grafo.hpp"

/** Una ciudad de LADO × LADO esquinas. Cada una da a las cuatro de al lado, menos en el borde. */
inline Grafo por_filas(std::uint32_t lado) {
    Grafo g;
    g.inicio.push_back(0);
    for (std::uint32_t f = 0; f < lado; ++f)
        for (std::uint32_t c = 0; c < lado; ++c) {
            const std::uint32_t v = f * lado + c;
            if (f > 0) g.vecinos.push_back(v - lado);
            if (c > 0) g.vecinos.push_back(v - 1);
            if (c + 1 < lado) g.vecinos.push_back(v + 1);
            if (f + 1 < lado) g.vecinos.push_back(v + lado);
            g.inicio.push_back(static_cast<std::uint32_t>(g.vecinos.size()));
        }
    return g;
}

// region: renumerar
/** El mismo grafo con otros números. `nuevo[v]` es el que le toca al que se llamaba v. */
inline Grafo renumerar(const Grafo& g, const std::vector<std::uint32_t>& nuevo) {
    std::vector<std::uint32_t> viejo(nuevo.size());
    for (std::uint32_t v = 0; v < nuevo.size(); ++v) viejo[nuevo[v]] = v;
    Grafo otro;
    otro.inicio.push_back(0);
    otro.vecinos.reserve(g.vecinos.size());
    for (const std::uint32_t v : viejo) {
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) otro.vecinos.push_back(nuevo[g.vecinos[k]]);
        otro.inicio.push_back(static_cast<std::uint32_t>(otro.vecinos.size()));
    }
    return otro;
}
// endregion

inline std::vector<std::uint32_t> al_azar(std::size_t n) {
    std::vector<std::uint32_t> nuevo(n);
    std::iota(nuevo.begin(), nuevo.end(), 0u);
    std::ranges::shuffle(nuevo, std::mt19937(17));
    return nuevo;
}

// region: por-niveles
/** Los más cercanos al origen llevan los números más bajos. */
inline std::vector<std::uint32_t> por_niveles(const Grafo& g, std::uint32_t origen) {
    const std::vector<std::uint32_t> lejos = distancias(g, origen);
    std::vector<std::uint32_t> orden(lejos.size()), nuevo(lejos.size());
    std::iota(orden.begin(), orden.end(), 0u);
    std::ranges::stable_sort(orden, {}, [&](std::uint32_t v) { return lejos[v]; });
    for (std::uint32_t puesto = 0; puesto < orden.size(); ++puesto) nuevo[orden[puesto]] = puesto;
    return nuevo;
}
// endregion
