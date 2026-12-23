#include "medir.hpp"
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <ctime>
#include <x86intrin.h>

// region: leer
std::uint64_t reloj(clockid_t cual) {
    timespec t;
    clock_gettime(cual, &t);
    return std::uint64_t(t.tv_sec) * 1'000'000'000 + t.tv_nsec;
}

std::uint64_t rdpru() {
    std::uint32_t bajos, altos;
    asm volatile("rdpru" : "=a"(bajos), "=d"(altos) : "c"(1));
    return std::uint64_t{altos} << 32 | bajos;
}
// endregion

// region: probar
template <class Leer>
void probar(const char* nombre, Leer leer) {
    double coste = 1e9;
    for (int vez = 0; vez < 50; vez++) {
        std::uint64_t antes = ciclos();
        for (int i = 0; i < 10'000; i++) usar(leer());
        coste = std::min(coste, (ciclos() - antes) / 10'000.0);
    }
    int iguales = 0, menores = 0;
    std::uint64_t anterior = leer();
    for (int i = 0; i < 1'000'000; i++) {
        std::uint64_t ahora = leer();
        iguales += ahora == anterior;
        menores += ahora < anterior;
        anterior = ahora;
    }
    std::printf("%-26s %6.0f %9d %9d\n", nombre, coste, iguales, menores);
}
// endregion

int main() {
    fijar();
    std::printf("%-26s %6s %9s %9s\n", "", "ciclos", "iguales", "menores");
    probar("CLOCK_MONOTONIC", [] { return reloj(CLOCK_MONOTONIC); });
    probar("CLOCK_MONOTONIC_COARSE",
           [] { return reloj(CLOCK_MONOTONIC_COARSE); });
    probar("CLOCK_PROCESS_CPUTIME_ID",
           [] { return reloj(CLOCK_PROCESS_CPUTIME_ID); });
    probar("rdtsc", [] { return __rdtsc(); });
    probar("rdpru", rdpru);
    probar("lfence rdpru lfence", ciclos);
}
