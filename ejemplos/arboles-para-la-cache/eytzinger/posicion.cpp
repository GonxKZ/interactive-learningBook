#include <cstdio>

#include "eytzinger.hpp"

// region: casilla
// Hay n = 2^h - 1 claves. La que está en el puesto i, contando desde 1, va a esta casilla.
std::size_t casilla(std::size_t i, std::size_t n) {
    return (n + 1 + i) >> (std::countr_zero(i) + 1);
}
// endregion

int main() {
    for (int h = 1; h <= 20; ++h) {
        const std::size_t n = (std::size_t{1} << h) - 1;
        std::vector<int> claves(n);
        for (std::size_t i = 0; i < n; ++i) claves[i] = int(i);
        const Eytzinger e(claves);
        for (std::size_t i = 1; i <= n; ++i)
            if (e.casillas()[casilla(i, n)] != claves[i - 1]) {
                std::puts("MAL");
                return 1;
            }
    }
    std::puts("coincide con `colocar` en todos los árboles llenos de 1 a 20 pisos");
}
