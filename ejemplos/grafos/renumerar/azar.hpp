#pragma once
#include "ciudad.hpp"

/** n vértices y m parejas al azar, cada una en los dos sentidos. */
inline Grafo parejas_al_azar(std::uint32_t n, std::uint32_t m) {
    std::mt19937 azar(5);
    std::vector<std::uint32_t> a(m), b(m);
    Grafo g{std::vector<std::uint32_t>(n + 1), std::vector<std::uint32_t>(2 * std::size_t{m})};
    for (std::uint32_t i = 0; i < m; ++i) a[i] = azar() % n, b[i] = azar() % n, ++g.inicio[a[i] + 1], ++g.inicio[b[i] + 1];
    for (std::uint32_t v = 0; v < n; ++v) g.inicio[v + 1] += g.inicio[v];
    std::vector<std::uint32_t> libre(g.inicio.begin(), g.inicio.end() - 1);
    for (std::uint32_t i = 0; i < m; ++i) g.vecinos[libre[a[i]]++] = b[i], g.vecinos[libre[b[i]]++] = a[i];
    return g;
}
