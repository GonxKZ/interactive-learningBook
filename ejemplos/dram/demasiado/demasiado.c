#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { CUANTOS = 1 << 26 };  // 512 MiB de números

static double ahora(void) {  // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    long *x = malloc(CUANTOS * sizeof *x);
    if (x == NULL) return 1;
    for (int i = 0; i < CUANTOS; i++) x[i] = i;

    // region: medir
    double suma = 0, antes = ahora();
    for (int vuelta = 0; vuelta < 4; vuelta++) {
        long a = 0, b = 0, c = 0, d = 0;
        for (int i = 0; i < CUANTOS; i += 4) {
            a += x[i];
            b += x[i + 1];
            c += x[i + 2];
            d += x[i + 3];
        }
        suma += a + b + c + d;
    }
    double tarda = ahora() - antes;
    printf("%.1f GB/s\n", 4.0 * CUANTOS * sizeof *x / tarda);
    // endregion
    return suma == 1;
}
