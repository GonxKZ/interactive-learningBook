#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { DATOS = 9, PASOS = 100'000'000 };

struct dato { struct dato *siguiente; };

static struct dato *volatile ultimo;

// region: recorrer
static double recorrer(char *memoria, int separacion) {
    for (int i = 0; i < DATOS; i++) {
        struct dato *este = (struct dato *)(memoria + i * separacion);
        este->siguiente = (struct dato *)(memoria + (i + 1) % DATOS * separacion);
    }

    struct dato *aqui = (struct dato *)memoria;
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    for (int paso = 0; paso < PASOS; paso++)
        aqui = aqui->siguiente;
    clock_gettime(CLOCK_MONOTONIC, &despues);

    ultimo = aqui;
    return (despues.tv_sec - antes.tv_sec) + (despues.tv_nsec - antes.tv_nsec) / 1e9;
}
// endregion

int main(void) {
    char *memoria = aligned_alloc(4096, 1 << 20);
    if (memoria == NULL) return 1;
    for (int vez = 1; vez <= 5; vez++) {
        printf("cada 4096 bytes: %.2f s   ", recorrer(memoria, 4096));
        printf("cada 4160 bytes: %.2f s\n", recorrer(memoria, 4160));
    }
    free(memoria);
}
