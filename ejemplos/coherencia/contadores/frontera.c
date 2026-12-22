// ¿Desde qué distancia dejan de estorbarse dos contadores?
#include "medir.h"

#define SUMAS 20000

alignas(64) static volatile uint64_t casilla[16];
static int la_de[2];

static void suma(int hilo) {
    volatile uint64_t *contador = &casilla[la_de[hilo]];
    for (int i = 0; i < SUMAS; i++)
        *contador = *contador + 1;
}

// region: main
int main(void) {
    static const int pareja[][2] = {{0, 1}, {0, 7}, {7, 8}, {0, 8}, {8, 15}};
    la_de[0] = 0;
    double solo = medir(1, suma) / SUMAS;
    printf("un hilo solo: %.2f ns por suma\n", solo);
    for (int i = 0; i < 5; i++) {
        la_de[0] = pareja[i][0];
        la_de[1] = pareja[i][1];
        double juntos = medir(2, suma) / SUMAS;
        printf("casillas %d y %d: %s (%.2f ns por suma)\n", la_de[0], la_de[1],
               juntos > 1.5 * solo ? "se estorban" : "no se estorban", juntos);
    }
}
// endregion
