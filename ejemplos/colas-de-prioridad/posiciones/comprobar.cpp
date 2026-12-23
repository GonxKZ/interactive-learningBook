#include <cstdio>
#include <map>
#include <random>

#include "con-posiciones.hpp"

int main() {
    constexpr std::uint32_t VERTICES = 500;
    std::mt19937 azar(1959);
    ConPosiciones<4> cola(VERTICES);
    std::map<std::uint32_t, std::uint32_t> cierto;
    for (int i = 0; i < 200'000; ++i) {
        const std::uint32_t v = std::uint32_t(azar() % VERTICES);
        const unsigned que = unsigned(azar() % 3);
        if (que == 0 && !cierto.empty()) {
            const auto [d, sale] = cola.sacar();
            for (const auto& [otro, suya] : cierto)
                if (suya < d) return std::printf("MAL: el %u estaba más cerca\n", otro), 1;
            if (cierto[sale] != d) return std::puts("MAL: la distancia no es la suya"), 1;
            cierto.erase(sale);
        } else if (!cierto.contains(v)) {
            cola.meter(v, cierto[v] = std::uint32_t(azar() % 100'000));
        } else {
            cierto[v] -= std::uint32_t(azar() % (cierto[v] + 1));
            cola.bajar_la_clave(v, cierto[v]);
        }
        if (!cola.coherente()) return std::puts("MAL: una posición apuntada no es la de verdad"), 1;
    }
    std::puts("doscientas mil operaciones, mirando después de cada una que las posiciones son las de verdad");
}
