#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { TANDAS = 20, VUELTAS = 60'000, VECES = 15, CONJUNTO_LIBRE = 100 * 4096 + 8 * 64 };

struct dato { struct dato *siguiente; };

static struct dato *volatile ultimo;

/* Enlaza los vecinos en círculo y en un orden barajado, que el procesador no puede adivinar.
   Entre cada dos pasa por «respiro» datos de otros conjuntos, que aciertan. */
static double nanosegundos_por_vecino(char *memoria, int vecinos, int respiro) {
    const int barajados[16] = {0, 5, 2, 7, 3, 1, 6, 4, 8, 9, 13, 10, 15, 11, 14, 12};
    int orden[16], cuantos = 0;
    for (int i = 0; i < 16; i++)
        if (barajados[i] < vecinos) orden[cuantos++] = barajados[i];

    struct dato *libre = (struct dato *)(memoria + CONJUNTO_LIBRE);
    for (int i = 0; i < vecinos; i++) {
        struct dato *este = (struct dato *)(memoria + orden[i] * 4096);
        for (int r = 0; r < respiro; r++) {
            este->siguiente = libre;
            este = libre++;
        }
        este->siguiente = (struct dato *)(memoria + orden[(i + 1) % vecinos] * 4096);
    }
    struct dato *aqui = (struct dato *)memoria;
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int paso = 0; paso < VUELTAS * (respiro + 1); paso++)
            aqui = aqui->siguiente;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / VUELTAS;
}

int main(void) {
    const int casos[] = {8, 9, 10, 12, 16};
    char *memoria = aligned_alloc(4096, 1 << 20);
    if (memoria == NULL) return 1;
    for (int respiro = 0; respiro <= 6; respiro++)
        for (int caso = 0; caso < 5; caso++) {
            printf("%d %d", respiro, casos[caso]);
            for (int vez = 0; vez < VECES; vez++)
                printf(" %.2f", nanosegundos_por_vecino(memoria, casos[caso], respiro));
            puts("");
        }
    free(memoria);
}
