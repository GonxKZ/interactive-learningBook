#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double ahora(void) {  // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: medir
static double velocidad(char *destino, const char *origen, size_t bytes) {
    size_t veces = (64ul << 20) / bytes + 1;  // que cada medida mueva 64 MiB o más
    double mejor = 0;
    for (int intento = 0; intento < 20; intento++) {
        double antes = ahora();
        for (size_t i = 0; i < veces; i++) {
            memcpy(destino, origen, bytes);
            __asm__ volatile("" ::: "memory");  // que el compilador no se ahorre las repeticiones
        }
        double va = veces * bytes / (ahora() - antes);
        if (va > mejor) mejor = va;
    }
    return mejor;
}
// endregion

int main(void) {
    size_t tope = 256ul << 20;
    char *origen = malloc(tope), *destino = malloc(tope);
    if (origen == NULL || destino == NULL) return 1;
    memset(origen, 7, tope);
    memset(destino, 0, tope);  // sin esto, la primera copia pagaría los fallos de página
    for (size_t bytes = 4096; bytes <= tope; bytes *= 4)
        printf("%8zu KiB  %6.1f GB/s\n", bytes / 1024, velocidad(destino, origen, bytes));
}
