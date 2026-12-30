#include <chrono>
#include <cstdio>
#include <unordered_map>

#include "suiza.hpp"

// region: deshacer
// La vuelta atrás de `mezclar`: qué clave da el hash que yo quiera.
u64 deshacer(u64 hash) {
    u64 inverso = 1;
    while (inverso * 0xb7d3'5a1e'9c46'f02bu != 1) inverso *= 2 - inverso * 0xb7d3'5a1e'9c46'f02bu;
    return (hash ^ hash >> 32) * inverso;
}
// endregion

template <class Trabajo>
double milisegundos(Trabajo trabajo) {
    const auto antes = std::chrono::steady_clock::now();
    trabajo();
    return std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - antes).count();
}

int main() {
    std::puts("claves   unordered_map, 1, 2, 3…   unordered_map, elegidas   suiza, elegidas");
    for (u64 n : {5'000u, 10'000u, 20'000u, 40'000u}) {
        // region: claves
        std::unordered_map<u64, u64> normal, atacada;
        normal.reserve(n);
        atacada.reserve(n);
        const u64 casillas = atacada.bucket_count();
        Suiza<> suiza(65'536);

        const double bien = milisegundos([&] { for (u64 i = 1; i <= n; ++i) normal[i] = i; });
        const double mal = milisegundos([&] { for (u64 i = 1; i <= n; ++i) atacada[i * casillas] = i; });
        const double mezclada = milisegundos([&] {
            for (u64 i = 1; i <= n; ++i) {
                const u64 k = deshacer(i << 32);  // los 32 bits de abajo del hash, a cero
                if (suiza.buscar(k) == nullptr) suiza.poner({k, i});
            }
        });
        // endregion
        std::printf("%6lu %20.2f ms %22.1f ms %14.1f ms\n", n, bien, mal, mezclada);
    }
}
