#include <cstdio>

#include "construir.hpp"

void fila(const char* nombre, const std::vector<std::uint32_t>& numeros) {
    std::printf("%-9s", nombre);
    for (const std::uint32_t x : numeros) std::printf("%3u", x);
    std::puts("");
}

int main() {
    // region: aristas
    const std::vector<Arista> aristas{{4, 5}, {0, 1}, {3, 0}, {1, 2}, {0, 3}, {4, 2}, {1, 4}, {3, 4}, {0, 4}};
    // endregion
    const Grafo g = construir(6, aristas);
    fila("inicio", g.inicio);
    fila("vecinos", g.vecinos);
    std::puts("");
    for (std::uint32_t v = 0; v < 6; ++v) {
        std::printf("de %u se va a", v);
        if (g.inicio[v] == g.inicio[v + 1]) std::printf(" ningún sitio");
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) std::printf(" %u", g.vecinos[k]);
        std::puts("");
    }
}
