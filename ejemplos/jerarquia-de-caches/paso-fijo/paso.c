#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { TANDAS = 20, SALTOS = 50'000 };
static const size_t BYTES = 1 << 28;

static void *volatile ultimo;

/* Nanosegundos por salto. Cada dato guarda la dirección del siguiente. */
static double seguir(void **aqui) {
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int i = 0; i < SALTOS; i++)
            aqui = *aqui;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / SALTOS;
}

int main(void) {
    char *memoria = aligned_alloc(4096, BYTES);
    if (memoria == NULL) return 1;
    for (size_t paso = 64; paso <= 8192; paso *= 2) {
        size_t cuantos = BYTES / paso;
        for (size_t i = 0; i < cuantos; i++)
            *(void **)(memoria + i * paso) = memoria + (i + 1) % cuantos * paso;
        printf("siempre %4zu bytes más allá %6.1f ns por salto\n", paso, seguir((void **)memoria));
    }

    /* Al azar: se enlaza cada línea consigo misma y se van cruzando parejas hasta dejar un solo círculo. */
    size_t lineas = BYTES / 64;
    for (size_t i = 0; i < lineas; i++)
        *(void **)(memoria + i * 64) = memoria + i * 64;
    uint64_t azar = 2026;
    for (size_t i = lineas - 1; i > 0; i--) {
        azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
        void **una = (void **)(memoria + i * 64), **otra = (void **)(memoria + azar % i * 64);
        void *guardada = *una;
        *una = *otra;
        *otra = guardada;
    }
    printf("adonde toque              %6.1f ns por salto\n", seguir((void **)memoria));
    free(memoria);
}
