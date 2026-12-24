#include <cstdio>
#include <string>

#include "mapa.hpp"

int main() {
    const auto de = vecinos();
    // region: pasos
    std::vector<int> lejos(CUANTOS, NUNCA);
    std::vector<bool> cerrado(CUANTOS);
    lejos[HAYA] = 0;
    for (int paso = 0; paso < CUANTOS; ++paso) {
        int v = NADIE;
        for (int u = 0; u < CUANTOS; ++u)
            if (!cerrado[u] && (v == NADIE || lejos[u] < lejos[v])) v = u;
        cerrado[v] = true;
        std::string cambios;
        for (const auto& [w, km] : de[v]) {
            if (lejos[v] + km >= lejos[w]) continue;
            cambios += std::string("  ") + NOMBRES[w] + " " + (lejos[w] == NUNCA ? "" : std::to_string(lejos[w]) + " -> ") +
                       std::to_string(lejos[v] + km);
            lejos[w] = lejos[v] + km;
        }
        std::printf("se cierra %-6s a %2d km  %s\n", NOMBRES[v], lejos[v], cambios.c_str());
    }
    // endregion
}
