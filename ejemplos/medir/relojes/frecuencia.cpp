#include "medir.hpp"
#include <cstdint>
#include <cstdio>
#include <ctime>
#include <x86intrin.h>

double microsegundos() {
    timespec t;
    clock_gettime(CLOCK_MONOTONIC_RAW, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

// region: main
int main() {
    fijar();
    std::puts("en cada microsegundo");
    std::puts("   rdtsc    ciclos");
    for (int vez = 0; vez < 5; vez++) {
        double pasa = microsegundos();
        std::uint64_t tsc = __rdtsc(), de_verdad = ciclos();
        for (long i = 0; i < 200'000'000; i++) usar(i);
        tsc = __rdtsc() - tsc, de_verdad = ciclos() - de_verdad;
        pasa = microsegundos() - pasa;
        std::printf("%8.0f %9.0f\n", tsc / pasa, de_verdad / pasa);
    }
}
// endregion
