#include <cstdlib>
#include <print>
#include <vector>

#include "criterios.hpp"

int main(int, char** argv) {
    std::vector<Marca> marcas;
    for (int i = 0; i < 1000; ++i)
        marcas.push_back({18 + i % 60, 9000 + i * 7919 % 9000});
    const int tope = std::atoi(argv[2]), vueltas = std::atoi(argv[3]);
    // region: usa
    const BajaDe objeto{tope};
    const auto lambda = [tope](const Marca& m) { return m.segundos < tope; };
    // endregion
    long suma = 0;
    for (int v = 0; v < vueltas; ++v) {
        asm volatile("" ::: "memory");
        switch (argv[1][0]) {
        case 'u': suma += cuantas(marcas, objeto); break;
        case 'l': suma += cuantas(marcas, lambda); break;
        case 'e': suma += cuantas_directa(marcas, lambda); break;
        default: return 1;
        }
    }
    std::println("{}", suma / vueltas);
}
