#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <time.h>

static double ahora(void) {  // en milisegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static long fallos(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

int main(void) {
    size_t bytes = 512ul << 20;
    char *origen = malloc(bytes), *destino = malloc(bytes);
    if (origen == NULL || destino == NULL) return 1;
    // region: medir
    memset(origen, 7, bytes);
    for (int vez = 1; vez <= 3; vez++) {
        long f = fallos();
        double t = ahora();
        memcpy(destino, origen, bytes);
        t = ahora() - t;
        printf("copia %d: %5.0f ms, %7ld fallos de página\n", vez, t, fallos() - f);
    }
    // endregion
    return destino[bytes - 1] != 7;
}
