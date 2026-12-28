#include <stdlib.h>

static long long pasos; // cuántas veces se alarga un viaje a medias

// region: conjuntos
// corto[S * n + j]: el camino más corto que sale de la 0, pasa por las
// ciudades de S y acaba en la j. S es un número con un bit por ciudad.
static int por_conjuntos(void) {
    uint32_t todas = 1u << n;
    int *corto = malloc(sizeof *corto * todas * n);
    for (uint32_t i = 0; i < todas * n; i++)
        corto[i] = INFINITO;
    corto[1 * n + 0] = 0;
    for (uint32_t s = 1; s < todas; s += 2) // los que tienen la 0
        for (int i = 0; i < n; i++) {
            if (corto[s * n + i] == INFINITO)
                continue;
            for (int j = 1; j < n; j++)
                if (!(s >> j & 1)) {
                    pasos++;
                    int sale = corto[s * n + i] + d[i][j];
                    int *otro = &corto[(s | 1u << j) * n + j];
                    if (sale < *otro)
                        *otro = sale;
                }
        }
    int mejor = INFINITO;
    for (int i = 1; i < n; i++) {
        int sale = corto[(todas - 1) * n + i] + d[i][0];
        if (sale < mejor)
            mejor = sale;
    }
    free(corto);
    return mejor;
}
// endregion
