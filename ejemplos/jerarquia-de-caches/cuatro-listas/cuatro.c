#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { NODOS = 1 << 20, LISTAS = 4 };

struct nodo { struct nodo *siguiente; long valor; char relleno[48]; };

// region: dos-maneras
static long una_detras_de_otra(struct nodo *const primeros[LISTAS]) {
    long suma = 0;
    for (int l = 0; l < LISTAS; l++)
        for (const struct nodo *n = primeros[l]; n != NULL; n = n->siguiente)
            suma += n->valor;
    return suma;
}

static long las_cuatro_a_la_vez(struct nodo *const primeros[LISTAS]) {
    const struct nodo *a = primeros[0], *b = primeros[1], *c = primeros[2], *d = primeros[3];
    long suma = 0;
    while (a != NULL) {
        suma += a->valor + b->valor + c->valor + d->valor;
        a = a->siguiente, b = b->siguiente, c = c->siguiente, d = d->siguiente;
    }
    return suma;
}
// endregion

static void medir(const char *nombre, long (*sumar)(struct nodo *const[LISTAS]), struct nodo *const primeros[LISTAS]) {
    double menor = 1e18;
    long suma = 0;
    for (int vez = 0; vez < 5; vez++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        suma = sumar(primeros);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    printf("%-22s suma %ld, %6.1f ns por nodo\n", nombre, suma, menor / NODOS / LISTAS);
}

int main(void) {
    size_t cuantos = (size_t)NODOS * LISTAS;
    struct nodo *nodos = aligned_alloc(64, cuantos * sizeof *nodos);
    uint32_t *orden = malloc(cuantos * sizeof *orden);
    if (nodos == NULL || orden == NULL) return 1;
    for (uint32_t i = 0; i < cuantos; i++) orden[i] = i;
    uint64_t azar = 2026;
    for (size_t i = cuantos - 1; i > 0; i--) {
        azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
        size_t j = azar % (i + 1);
        uint32_t otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    struct nodo *primeros[LISTAS];
    for (size_t i = 0; i < cuantos; i++) {
        struct nodo *n = &nodos[orden[i]];
        n->valor = orden[i];
        n->siguiente = i % NODOS == NODOS - 1 ? NULL : &nodos[orden[i + 1]];
        if (i % NODOS == 0) primeros[i / NODOS] = n;
    }
    medir("una detrás de otra", una_detras_de_otra, primeros);
    medir("las cuatro a la vez", las_cuatro_a_la_vez, primeros);
    free(orden);
    free(nodos);
}
