#include <stdio.h>
#include <stdlib.h>
#include <time.h>

struct nodo {
    struct nodo *izq, *der;
};

static struct nodo *crea(int altura) {
    struct nodo *n = malloc(sizeof *n);
    if (n == nullptr) exit(1);
    n->izq = altura > 0 ? crea(altura - 1) : nullptr;
    n->der = altura > 0 ? crea(altura - 1) : nullptr;
    return n;
}

static void libera(struct nodo *n) {
    if (n->izq != nullptr) {
        libera(n->izq);
        libera(n->der);
    }
    free(n);
}

// region: medir
static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

int main(void) {
    double menos = 1e9;
    for (int vez = 0; vez < 20; vez++) {
        struct nodo *raiz = crea(18);
        double antes = milisegundos();
        libera(raiz);
        double tarda = milisegundos() - antes;
        if (tarda < menos) menos = tarda;
    }
    printf("soltar 524287 nodos: %.1f ms\n", menos);
}
// endregion
