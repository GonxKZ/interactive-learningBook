#include <cstdio>
#include <random>
#include <vector>

#include "algoritmos.hpp"

// region: cache
/** Una caché de 32 KiB con 64 conjuntos de 8 líneas, que tira la que lleva más tiempo sin usarse. */
struct Cache {
    long fallos = 0;
    std::uint64_t lineas[64][8] = {};

    void mirar(const int* p) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(p) / 64;
        std::uint64_t anterior = linea;
        for (std::uint64_t& sitio : lineas[linea % 64]) {
            const std::uint64_t estaba = sitio;
            sitio = anterior;
            if (estaba == linea) return;
            anterior = estaba;
        }
        ++fallos;
    }
};
// endregion

Cache cache;
long miradas = 0;

int main() {
    const struct {
        const char* nombre;
        void (*ordenar)(Espia, std::ptrdiff_t);
    } todos[] = {{"std::sort", rapida}, {"heapsort", monticulo}, {"mergesort", mezcla}, {"radix", por_bytes}};

    Espia::al_mirar = [](const int* p) {
        ++miradas;
        cache.mirar(p);
    };
    std::puts("un millón de enteros   accesos por elemento   líneas que se traen por elemento");
    for (const auto& [nombre, ordenar] : todos) {
        constexpr int N = 1 << 20;
        std::mt19937 azar(4);
        std::vector<int> memoria(2 * N);
        for (int i = 0; i < N; ++i) memoria[i] = static_cast<int>(azar() >> 1);
        cache = {};
        miradas = 0;
        ordenar(Espia{memoria.data()}, N);
        std::printf("%-20s  %21.1f  %33.2f\n", nombre, 1.0 * miradas / N, 1.0 * cache.fallos / N);
    }
}
