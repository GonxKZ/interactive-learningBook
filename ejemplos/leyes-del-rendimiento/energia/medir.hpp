#pragma once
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

// region: usar
// Obliga a tener calculado el valor, y no hace nada con él.
template <class T>
void usar(const T& valor) {
    asm volatile("" : : "r,m"(valor) : "memory");
}
// endregion
