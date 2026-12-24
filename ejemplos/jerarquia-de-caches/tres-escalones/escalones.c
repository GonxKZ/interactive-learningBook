#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { TANDAS = 400, PASOS = 20'000, DATOS = 16, BYTES = 2 << 20 };

static void *volatile ultimo;

// region: enlazar
/* Dieciséis datos separados siempre lo mismo. El orden va barajado para que nadie lo adivine. */
static void **enlazar(char *memoria, int separacion) {
    static const int orden[DATOS] = {0, 11, 5, 14, 2, 9, 7, 12, 1, 15, 4, 10, 13, 3, 8, 6};
    for (int i = 0; i < DATOS; i++)
        *(void **)(memoria + orden[i] * separacion) = memoria + orden[(i + 1) % DATOS] * separacion;
    return (void **)memoria;
}
// endregion

static double nanosegundos_por_paso(void **aqui) {
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int paso = 0; paso < PASOS; paso++)
            aqui = *aqui;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / PASOS;
}

int main(void) {
    /* En una página de 2 MiB, los 21 bits de abajo de una dirección son también los de la memoria. */
    char *memoria = aligned_alloc(BYTES, BYTES);
    if (memoria == NULL || madvise(memoria, BYTES, MADV_HUGEPAGE) != 0) return 1;
    memset(memoria, 0, BYTES);
    /* Si Linux no tenía ninguna libre, la ha dado en trozos. Se le pide que la junte, y si no puede, no se mide. */
    int intentos = 0;
    while (madvise(memoria, BYTES, MADV_COLLAPSE) != 0) {
        if (++intentos == 200) return 1;
        usleep(50'000);
    }

    static const int separaciones[] = {4096 + 64, 4096, 131'072};
    double regla = nanosegundos_por_paso(enlazar(memoria, separaciones[0])) / 4;
    for (int s = 0; s < 3; s++) {
        double ns = nanosegundos_por_paso(enlazar(memoria, separaciones[s]));
        printf("cada %6d bytes  %5.1f ns  %3.0f ciclos\n", separaciones[s], ns, ns / regla);
    }
    free(memoria);
}
