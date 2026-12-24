#include <algorithm>
#include <cstdio>
#include <random>

#include "conjuntos.hpp"

struct Cuidado {
    const char* nombre;
    bool rango, aplanar;
};
constexpr Cuidado CUIDADOS[]{{"sin ningún cuidado", false, false},
                             {"por rango         ", true, false},
                             {"aplanando         ", false, true},
                             {"las dos cosas     ", true, true}};

template <class Parejas>
void probar(const char* que, std::uint32_t n, std::uint32_t cuantas, Parejas pareja) {
    std::printf("%s\n                    enlaces por búsqueda   altura al final\n", que);
    for (const auto& [nombre, rango, aplanar] : CUIDADOS) {
        Conjuntos c(n, rango, aplanar);
        for (std::uint32_t i = 0; i < cuantas; ++i) {
            const auto [a, b] = pareja(i);
            c.unir(a, b);
        }
        std::printf("%s  %20.2f   %15u\n", nombre, 0.5 * static_cast<double>(c.enlaces) / cuantas, c.altura());
    }
}

int main() {
    constexpr std::uint32_t N = 10'000;
    std::mt19937 azar(6);
    std::vector<std::pair<std::uint32_t, std::uint32_t>> parejas(4 * N);
    for (auto& [a, b] : parejas) a = azar() % N, b = azar() % N;
    probar("diez mil elementos, cuarenta mil parejas al azar", N, 4 * N, [&](std::uint32_t i) { return parejas[i]; });
    std::puts("");
    // region: fila
    probar("diez mil elementos, el primero con cada uno de los demás", N, N - 1,
           [](std::uint32_t i) { return std::pair{0u, i + 1}; });
    // endregion
}
