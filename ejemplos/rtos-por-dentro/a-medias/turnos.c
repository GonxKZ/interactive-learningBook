#include <stdint.h>
#include <stdio.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

static uint64_t *pila_main, *pila_pares, *pila_impares;

// region: funciones
static void pares(void) {
    for (int n = 0; n < 6; n += 2) {
        printf("%d ", n);
        cambiar(&pila_pares, pila_impares);
    }
    cambiar(&pila_pares, pila_main);
}

static void impares(void) {
    for (int n = 1;; n += 2) {
        printf("%d ", n);
        cambiar(&pila_impares, pila_pares);
    }
}
// endregion

// region: nacer
enum { PALABRAS = 2048 };
static _Alignas(16) uint64_t sitio_pares[PALABRAS], sitio_impares[PALABRAS];

static uint64_t *nacer(uint64_t *sitio, void (*funcion)(void)) {
    uint64_t *cima = sitio + PALABRAS;
    *--cima = 0;                       // aquí buscaría su vuelta: no la tiene
    *--cima = (uint64_t)funcion;       // lo que se llevará el ret
    for (int i = 0; i < 6; i++) {
        *--cima = 0;                   // lo que se llevarán los seis pop
    }
    return cima;
}
// endregion

// region: main
int main(void) {
    pila_pares = nacer(sitio_pares, pares);
    pila_impares = nacer(sitio_impares, impares);
    cambiar(&pila_main, pila_pares);
    puts("fin");
}
// endregion
