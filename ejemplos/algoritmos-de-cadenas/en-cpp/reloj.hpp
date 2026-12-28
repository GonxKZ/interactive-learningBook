#pragma once

#include <algorithm>
#include <chrono>

// Los nanosegundos de la más corta de varias veces.
double la_mejor(int veces, const auto& tarea) {
    double menor = 1e18;
    for (int vez = 0; vez < veces; ++vez) {
        const auto antes = std::chrono::steady_clock::now();
        tarea();
        const std::chrono::duration<double, std::nano> tarda = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, tarda.count());
    }
    return menor;
}

// Lo que dura un ciclo: cien mil sumas en cadena, a una por ciclo.
inline double un_ciclo() {
    return la_mejor(100, [] {
               long x = 0;
               for (int i = 0; i < 100'000; ++i) asm volatile("add $1, %0" : "+r"(x) : : "cc");
           }) / 100'000;
}
