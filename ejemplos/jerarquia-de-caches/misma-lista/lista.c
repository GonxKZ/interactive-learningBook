#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { NODOS = 1 << 22 };

// region: recorrer
struct nodo {
    struct nodo *siguiente;
    long valor;
    char relleno[48];
};

static long sumar(const struct nodo *aqui) {
    long suma = 0;
    for (; aqui != NULL; aqui = aqui->siguiente)
        suma += aqui->valor;
    return suma;
}
// endregion

/* Une los nodos siguiendo el orden que recibe y devuelve el primero. */
static struct nodo *enlazar(struct nodo *nodos, const int *orden) {
    for (int i = 0; i + 1 < NODOS; i++)
        nodos[orden[i]].siguiente = &nodos[orden[i + 1]];
    nodos[orden[NODOS - 1]].siguiente = NULL;
    return &nodos[orden[0]];
}

static void medir(const char *cual, const struct nodo *primero) {
    long suma = 0;
    double menor = 1e9;
    for (int vez = 0; vez < 5; vez++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        suma = sumar(primero);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double s = (despues.tv_sec - antes.tv_sec) + (despues.tv_nsec - antes.tv_nsec) / 1e9;
        if (s < menor) menor = s;
    }
    printf("%-9s suma %ld en %5.3f s, %5.1f ns por nodo\n", cual, suma, menor, menor * 1e9 / NODOS);
}

int main(void) {
    struct nodo *nodos = aligned_alloc(64, sizeof(struct nodo) * NODOS);
    int *orden = malloc(sizeof(int) * NODOS);
    if (nodos == NULL || orden == NULL) return 1;
    for (int i = 0; i < NODOS; i++) {
        nodos[i].valor = i;
        orden[i] = i;
    }
    medir("en orden", enlazar(nodos, orden));

    srandom(2026);
    for (int i = NODOS - 1; i > 0; i--) {
        int j = random() % (i + 1), otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    medir("barajada", enlazar(nodos, orden));
    free(orden);
    free(nodos);
}
