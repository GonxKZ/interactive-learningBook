#include <cstdio>

#include "azar.hpp"

constexpr std::uint32_t NADIE = -1;

struct Ronda {
    std::vector<std::uint32_t> frontera;
    std::uint64_t miradas = 0;
};

// region: abajo
/** Cada uno de la frontera mira a todos sus vecinos. */
Ronda hacia_abajo(const Grafo& g, std::vector<std::uint32_t>& padre, const std::vector<std::uint32_t>& frontera) {
    Ronda r;
    for (const std::uint32_t v : frontera)
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
            ++r.miradas;
            const std::uint32_t w = g.vecinos[k];
            if (padre[w] == NADIE) padre[w] = v, r.frontera.push_back(w);
        }
    return r;
}
// endregion

// region: arriba
/** Cada uno que no se ha visto busca entre sus vecinos a uno de la frontera, y con el primero le vale. */
Ronda hacia_arriba(const Grafo& g, std::vector<std::uint32_t>& padre, const std::vector<std::uint32_t>& frontera) {
    Ronda r;
    std::vector<bool> esta(padre.size());
    for (const std::uint32_t v : frontera) esta[v] = true;
    for (std::uint32_t v = 0; v < padre.size(); ++v) {
        if (padre[v] != NADIE) continue;
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
            ++r.miradas;
            if (!esta[g.vecinos[k]]) continue;
            padre[v] = g.vecinos[k];
            r.frontera.push_back(v);
            break;
        }
    }
    return r;
}
// endregion

void recorrer(const char* que, const Grafo& g, bool nivel_a_nivel) {
    const std::size_t n = g.inicio.size() - 1;
    std::vector<std::uint32_t> padre(n, NADIE), frontera{0};
    padre[0] = 0;
    std::uint64_t abajo = 0, arriba = 0, lo_mejor = 0;
    std::printf("%s\n", que);
    if (nivel_a_nivel) std::puts("nivel   frontera   hacia abajo  hacia arriba");
    for (int nivel = 0; !frontera.empty(); ++nivel) {
        std::vector<std::uint32_t> copia = padre;
        const Ronda una = hacia_abajo(g, padre, frontera), otra = hacia_arriba(g, copia, frontera);
        if (nivel_a_nivel)
            std::printf("%5d  %9zu  %12llu  %12llu\n", nivel, frontera.size(), static_cast<unsigned long long>(una.miradas),
                        static_cast<unsigned long long>(otra.miradas));
        abajo += una.miradas, arriba += otra.miradas;
        // region: elegir
        const bool es_grande = frontera.size() > n / 20;
        // endregion
        lo_mejor += es_grande ? otra.miradas : una.miradas;
        frontera = una.frontera;
    }
    std::printf("siempre hacia abajo %llu, siempre hacia arriba %llu, eligiendo %llu\n", static_cast<unsigned long long>(abajo),
                static_cast<unsigned long long>(arriba), static_cast<unsigned long long>(lo_mejor));
}

int main() {
    recorrer("un millón de vértices y 16 millones de aristas al azar", parejas_al_azar(1 << 20, 1 << 23), true);
    std::puts("");
    recorrer("una ciudad de 256 por 256 esquinas", por_filas(256), false);
}
