#include <cstdio>
#include <random>
#include <vector>

#include "algoritmos.hpp"

// region: cache
/** Una caché de 32 KiB. En cada conjunto se tira la línea que lleva más tiempo sin usarse. */
template <int CONJUNTOS>
struct Cache {
    long fallos = 0;
    std::uint64_t lineas[CONJUNTOS][512 / CONJUNTOS] = {};

    void mirar(const int* p) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(p) / 64;
        std::uint64_t anterior = linea;
        for (std::uint64_t& sitio : lineas[linea % CONJUNTOS]) {
            const std::uint64_t estaba = sitio;
            sitio = anterior;
            if (estaba == linea) return;
            anterior = estaba;
        }
        ++fallos;
    }
};
// endregion

Cache<64> cache;  // ocho líneas en cada conjunto, como la de este procesador
Cache<1> suelta;  // cualquier línea en cualquier sitio
long miradas = 0;

int main() {
    const struct {
        const char* nombre;
        void (*ordenar)(Espia, std::ptrdiff_t);
    } todos[] = {{"std::sort", rapida}, {"heapsort", monticulo}, {"mergesort", mezcla}, {"radix", por_bytes}};

    Espia::al_mirar = [](const int* p) {
        ++miradas;
        cache.mirar(p);
        suelta.mirar(p);
    };
    std::puts("un millón de    accesos por   líneas que se traen    y en una caché\n"
              "enteros            elemento          por elemento     sin conjuntos");
    for (const auto& [nombre, ordenar] : todos) {
        constexpr int N = 1 << 20;
        std::mt19937 azar(4);
        std::vector<int> memoria(2 * N);
        for (int i = 0; i < N; ++i) memoria[i] = static_cast<int>(azar() >> 1);
        cache = {};
        suelta = {};
        miradas = 0;
        ordenar(Espia{memoria.data()}, N);
        std::printf("%-12s  %13.1f  %20.2f  %16.2f\n", nombre, 1.0 * miradas / N, 1.0 * cache.fallos / N, 1.0 * suelta.fallos / N);
    }
}
