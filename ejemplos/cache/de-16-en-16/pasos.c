#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { ENTEROS = 64 * 1024 * 1024, VECES = 11 };

// region: bucle
static void triplicar(int *a, long separacion) {
    for (long i = 0; i < ENTEROS; i += separacion)
        a[i] *= 3;
}
// endregion

static double milisegundos(int *a, long separacion) {
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    triplicar(a, separacion);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return (despues.tv_sec - antes.tv_sec) * 1e3 + (despues.tv_nsec - antes.tv_nsec) / 1e6;
}

int main(void) {
    enum { CASOS = 11 };
    double medida[CASOS][VECES];
    int *a = malloc(ENTEROS * sizeof(int));
    if (a == NULL) return 1;
    for (long i = 0; i < ENTEROS; i++) a[i] = 1;

    for (int vez = 0; vez < VECES; vez++)
        for (int caso = 0; caso < CASOS; caso++)
            medida[caso][vez] = milisegundos(a, 1L << caso);

    for (int caso = 0; caso < CASOS; caso++) {
        printf("%d", 1 << caso);
        for (int vez = 0; vez < VECES; vez++) printf(" %.1f", medida[caso][vez]);
        puts("");
    }
    free(a);
}
