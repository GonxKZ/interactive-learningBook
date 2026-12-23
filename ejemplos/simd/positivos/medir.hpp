#pragma once
#include <algorithm>
#include <cstdint>
#include <sched.h>

// region: fijar
// Deja el programa en el procesador en el que está ahora.
inline void fijar() {
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(sched_getcpu(), &uno);
    sched_setaffinity(0, sizeof uno, &uno);
}
// endregion

// region: ciclos
// Ciclos que ha dado este núcleo desde que se encendió.
inline std::uint64_t ciclos() {
    std::uint32_t bajos, altos;
    asm volatile("lfence; rdpru; lfence"
                 : "=a"(bajos), "=d"(altos)
                 : "c"(1));
    return std::uint64_t{altos} << 32 | bajos;
}
// endregion

// region: por-vuelta
// Los ciclos de la más corta de doscientas veces.
template <class Trabajo>
double la_mas_corta(Trabajo trabajo) {
    double mejor = 1e18;
    for (int vez = 0; vez < 200; ++vez) {
        std::uint64_t antes = ciclos();
        auto sale = trabajo();
        asm volatile("" : : "r,m"(sale) : "memory");
        mejor = std::min(mejor, double(ciclos() - antes));
    }
    return mejor;
}

// Lo que tarda cada vuelta. Se resta lo que cuesta medir una función que no hace nada.
template <class Trabajo>
double por_vuelta(int vueltas, Trabajo trabajo) {
    return (la_mas_corta(trabajo) - la_mas_corta([] { return 0; })) / vueltas;
}
// endregion
