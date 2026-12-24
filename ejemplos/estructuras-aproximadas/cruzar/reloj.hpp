#pragma once

#include <algorithm>
#include <chrono>
#include <cstdint>

inline double nanosegundos() {
    const auto ahora = std::chrono::steady_clock::now().time_since_epoch();
    return std::chrono::duration<double, std::nano>(ahora).count();
}

// Lo que dura un ciclo, con una cadena de sumas a una por ciclo. Van de
// veinte en veinte para que no se note el salto del bucle, que con el otro
// hilo del núcleo trabajando le quita el sitio a la suma. El procesador cambia
// de velocidad, y hay que mirarlo cada vez.
inline double un_ciclo() {
    double menor = 1e18;
    for (int vez = 0; vez < 10; ++vez) {
        const double antes = nanosegundos();
        std::uint64_t x = 0;
        for (int i = 0; i < 100; ++i)
            asm volatile(".rept 20\n\tadd $1, %0\n\t.endr" : "+r"(x) : : "cc");
        menor = std::min(menor, (nanosegundos() - antes) / 2000);
    }
    return menor;
}

// Los ciclos de la más corta de varias veces.
double ciclos(int veces, const auto& tarea) {
    double menor = 1e18;
    for (int vez = 0; vez < veces; ++vez) {
        const double uno = un_ciclo(), antes = nanosegundos();
        tarea();
        const double tarda = nanosegundos() - antes;
        menor = std::min(menor, tarda / std::min(uno, un_ciclo()));
    }
    return menor;
}
