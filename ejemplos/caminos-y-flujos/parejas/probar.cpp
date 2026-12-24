#include <cstdio>
#include <random>
#include <set>

#include "parejas.hpp"

// region: probar
/** Prueba todas las maneras. `libres` tiene un bit por cada turno que queda. */
int a_mano(const std::vector<std::vector<int>>& puede, std::size_t i, unsigned libres) {
    if (i == puede.size()) return 0;
    int mejor = a_mano(puede, i + 1, libres);
    for (const int j : puede[i])
        if (libres >> j & 1) mejor = std::max(mejor, 1 + a_mano(puede, i + 1, libres & ~(1u << j)));
    return mejor;
}

int main() {
    std::mt19937 azar(4);
    int parejas = 0;
    for (int prueba = 0; prueba < 3000; ++prueba) {
        const int personas = static_cast<int>(azar() % 9), turnos = 1 + static_cast<int>(azar() % 8);
        std::vector<std::vector<int>> puede(static_cast<std::size_t>(personas));
        for (auto& p : puede)
            for (int j = 0; j < turnos; ++j)
                if (azar() % 4 == 0) p.push_back(j);
        const std::vector<int> toca = emparejar(puede, turnos);
        std::set<int> dados;
        int cuantas = 0;
        for (std::size_t i = 0; i < puede.size(); ++i) {
            if (toca[i] == -1) continue;
            if (std::ranges::find(puede[i], toca[i]) == puede[i].end()) return std::puts("no podía"), 1;
            if (!dados.insert(toca[i]).second) return std::puts("dos en el mismo turno"), 1;
            ++cuantas;
        }
        if (cuantas != a_mano(puede, 0, ~0u)) return std::puts("caben más"), 1;
        parejas += cuantas;
    }
    std::printf("3000 repartos y %d parejas, y nunca cabían más\n", parejas);
}
// endregion
