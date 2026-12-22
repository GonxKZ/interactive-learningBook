#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { TANDAS = 20, PASOS = 100'000, VECES = 15, MAS_VECINOS = 24 };

struct dato { struct dato *siguiente; };

static struct dato *volatile ultimo;

/* Veinte tandas cortas; cuenta la más rápida, que es la que menos ha estorbado el resto de la máquina. */
static double nanosegundos_por_paso(char *memoria, int vecinos, int separacion) {
    for (int i = 0; i < vecinos; i++) {
        struct dato *este = (struct dato *)(memoria + i * separacion);
        este->siguiente = (struct dato *)(memoria + (i + 1) % vecinos * separacion);
    }
    struct dato *aqui = (struct dato *)memoria;
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int paso = 0; paso < PASOS; paso++)
            aqui = aqui->siguiente;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / PASOS;
}

// region: orden
int main(void) {
    static double medida[2][MAS_VECINOS + 1][VECES];
    const int separaciones[2] = {4096, 4160};
    char *memoria = aligned_alloc(4096, 1 << 20);
    if (memoria == NULL) return 1;

    for (int vez = 0; vez < VECES; vez++)
        for (int vecinos = 1; vecinos <= MAS_VECINOS; vecinos++)
            for (int s = 0; s < 2; s++)
                medida[s][vecinos][vez] = nanosegundos_por_paso(memoria, vecinos, separaciones[s]);
// endregion

    for (int s = 0; s < 2; s++)
        for (int vecinos = 1; vecinos <= MAS_VECINOS; vecinos++) {
            printf("%d %d", separaciones[s], vecinos);
            for (int vez = 0; vez < VECES; vez++) printf(" %.2f", medida[s][vecinos][vez]);
            puts("");
        }
    free(memoria);
}
