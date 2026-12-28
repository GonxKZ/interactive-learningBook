#pragma once
#include <cstdint>
#include <vector>

struct Arista {
    std::uint32_t de, a;
};

struct Grafo {
    std::vector<std::uint32_t> inicio;
    std::vector<std::uint32_t> vecinos;
};

// region: construir
inline Grafo construir(std::uint32_t n, const std::vector<Arista>& aristas) {
    Grafo g{std::vector<std::uint32_t>(n + 1), std::vector<std::uint32_t>(aristas.size())};
    for (const Arista& una : aristas) ++g.inicio[una.de + 1];               // cuántas salen de cada uno
    for (std::uint32_t v = 0; v < n; ++v) g.inicio[v + 1] += g.inicio[v];    // cuántas van antes de las suyas
    std::vector<std::uint32_t> libre(g.inicio.begin(), g.inicio.end() - 1);
    for (const Arista& una : aristas) g.vecinos[libre[una.de]++] = una.a;    // cada una, a su sitio
    return g;
}
// endregion
