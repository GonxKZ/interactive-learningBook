#include <stdio.h>
#include <stdlib.h>

struct nodo {
    struct nodo *izq, *der;
};

// region: arbol
static struct nodo *crea(int altura) {
    struct nodo *n = malloc(sizeof *n);
    if (n == nullptr) exit(1);
    n->izq = altura > 0 ? crea(altura - 1) : nullptr;
    n->der = altura > 0 ? crea(altura - 1) : nullptr;
    return n;
}

static long cuenta(const struct nodo *n) {
    return n->izq == nullptr ? 1 : 1 + cuenta(n->izq) + cuenta(n->der);
}

static void libera(struct nodo *n) {
    if (n->izq != nullptr) {
        libera(n->izq);
        libera(n->der);
    }
    free(n);
}
// endregion

// region: programa
int main(int argc, char *argv[]) {
    int altura = argc > 1 ? atoi(argv[1]) : 18;
    struct nodo *largo = crea(altura);
    long nodos = 0;
    for (int a = 4; a <= altura; a += 2) {
        for (long i = 0; i < 1L << (altura - a + 4); i++) {
            struct nodo *corto = crea(a);
            nodos += cuenta(corto);
            libera(corto);
        }
    }
    printf("%ld nodos\n", nodos + cuenta(largo));
    libera(largo);
}
// endregion
