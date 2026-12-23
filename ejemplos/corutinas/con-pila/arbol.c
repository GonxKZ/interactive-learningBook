#define _GNU_SOURCE
#include "corutina.h"

// region: arbol
typedef struct nodo { struct nodo *izquierda; int clave; struct nodo *derecha; } nodo;

static void recorre(void *a) {
    nodo *n = a;
    if (n == NULL) return;
    recorre(n->izquierda);
    cede(n->clave);
    recorre(n->derecha);
}

int main(void) {
    nodo uno = {NULL, 1, NULL}, tres = {NULL, 3, NULL}, cinco = {NULL, 5, NULL};
    nodo dos = {&uno, 2, &tres}, cuatro = {&dos, 4, &cinco};

    corutina *c = crea(recorre, &cuatro);
    while (sigue(c)) printf("%d ", c->valor);
    puts("");
    tira(c);
// endregion

    enum { CUANTAS = 1000 };
    size_t paginas = 0;
    for (int i = 0; i < CUANTAS; i++) {
        corutina *d = crea(recorre, &cuatro);
        sigue(d);
        unsigned char estan[PILA / 4096];
        mincore(d->memoria, PILA, estan);
        for (int p = 0; p < PILA / 4096; p++) paginas += estan[p] & 1;
        tira(d);
    }
    printf("%d corutinas paradas: %zu bytes de pila cada una\n", CUANTAS, paginas * 4096 / CUANTAS);
}
