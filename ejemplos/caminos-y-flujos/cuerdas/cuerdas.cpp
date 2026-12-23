#include <algorithm>
#include <cstdio>
#include <cstdlib>

#include "mapa.hpp"

int main() {
    // region: colgar
    std::vector<int> cuelga(CUANTOS, NUNCA);
    cuelga[HAYA] = 0;
    for (int vuelta = 1; vuelta < CUANTOS; ++vuelta)
        for (const auto [largo, a, b] : TRAMOS) {
            if (cuelga[a] != NUNCA) cuelga[b] = std::min(cuelga[b], cuelga[a] + largo);
            if (cuelga[b] != NUNCA) cuelga[a] = std::min(cuelga[a], cuelga[b] + largo);
        }
    for (const auto [largo, a, b] : TRAMOS) {
        const int altura = std::abs(cuelga[a] - cuelga[b]);
        std::printf("%-6s y %-6s  cuerda de %2d, entre los nudos %2d  %s\n", NOMBRES[a], NOMBRES[b], largo, altura,
                    altura == largo ? "tensa" : "");
    }
    // endregion
    std::printf("Alba queda %d por debajo de Haya\n", cuelga[ALBA]);
}
