#pragma once

#include <algorithm>
#include <chrono>
#include <cstddef>

// Para que el compilador no quite una cuenta que no usa nadie, ni dé por sabido lo que hay en memoria.
inline void usa(std::size_t valor) { asm volatile("" : : "r"(valor) : "memory"); }

inline double nanosegundos(const auto& tarea) {
    const auto antes = std::chrono::steady_clock::now();
    tarea();
    return std::chrono::duration<double, std::nano>(std::chrono::steady_clock::now() - antes).count();
}

// Lo que dura un ciclo ahora mismo: dos mil sumas en cadena, a una por ciclo. La mejor de diez, por
// si a mitad entra otro programa.
inline double un_ciclo() {
    double menor = 1e18;
    for (int vez = 0; vez < 10; ++vez)
        menor = std::min(menor, nanosegundos([] {
                             long x = 0;
                             for (int i = 0; i < 2'000; ++i) asm volatile("add $1, %0" : "+r"(x) : : "cc");
                         }) / 2'000);
    return menor;
}

// Los nanosegundos de la más corta de varias veces.
inline double la_mejor(int veces, const auto& tarea) {
    double menor = nanosegundos(tarea);
    for (int vez = 1; vez < veces; ++vez) menor = std::min(menor, nanosegundos(tarea));
    return menor;
}

// Los ciclos que tarda la tarea. El reloj del procesador cambia de velocidad, y por eso el ciclo se
// mide antes y después. Se llama muchas veces y se queda la menor.
inline double ciclos(const auto& tarea) {
    const double antes = un_ciclo(), tarda = nanosegundos(tarea);
    return tarda / std::min(antes, un_ciclo());
}
