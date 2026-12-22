#include <stdint.h>
#include <stdio.h>
#include <time.h>

uint64_t una(uint64_t k, long veces);
uint64_t cuatro(uint64_t k, long veces);

double segundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

int main(void) {
    double t0 = segundos();
    uint64_t x = una(3, 1000000000);
    double t1 = segundos();
    uint64_t y = cuatro(3, 1000000000);
    double t2 = segundos();
    printf("una cadena:     %.3f s, resultado %lu\n", t1 - t0, x);
    printf("cuatro cadenas: %.3f s, resultado %lu\n", t2 - t1, y);
}
