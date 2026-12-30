#pragma once
#include <cstdint>
#include <vector>

// region: grafo
/** Los vecinos de todos, seguidos. Los de v están en `vecinos` desde `inicio[v]` hasta justo antes de `inicio[v + 1]`. */
struct Grafo {
    std::vector<std::uint32_t> inicio;
    std::vector<std::uint32_t> vecinos;
};
// endregion

// region: bfs
constexpr std::uint32_t SIN_VER = -1;

/** A cuántas aristas está cada vértice del origen. */
inline std::vector<std::uint32_t> distancias(const Grafo& g, std::uint32_t origen) {
    std::vector<std::uint32_t> lejos(g.inicio.size() - 1, SIN_VER);
    std::vector<std::uint32_t> cola(lejos.size());
    std::size_t entran = 0;
    lejos[origen] = 0;
    cola[entran++] = origen;
    for (std::size_t sale = 0; sale < entran; ++sale) {
        const std::uint32_t v = cola[sale];
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
            const std::uint32_t w = g.vecinos[k];
            if (lejos[w] == SIN_VER) {
                lejos[w] = lejos[v] + 1;
                cola[entran++] = w;
            }
        }
    }
    return lejos;
}
// endregion
