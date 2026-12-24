#include <stdio.h>
#include <stdlib.h>

struct nodo {
    struct nodo *izq, *der;
};

// region: arena
struct arena {
    struct nodo *base;
    size_t usados;
};

static struct arena nueva(int altura) {
    struct nodo *base = malloc(sizeof(struct nodo) << (altura + 1));
    if (base == nullptr) exit(1);
    return (struct arena){.base = base};
}

static struct nodo *crea(struct arena *de, int altura) {
    struct nodo *n = &de->base[de->usados++];
    n->izq = altura > 0 ? crea(de, altura - 1) : nullptr;
    n->der = altura > 0 ? crea(de, altura - 1) : nullptr;
    return n;
}
// endregion

static long cuenta(const struct nodo *n) {
    return n->izq == nullptr ? 1 : 1 + cuenta(n->izq) + cuenta(n->der);
}

// region: programa
int main(int argc, char *argv[]) {
    int altura = argc > 1 ? atoi(argv[1]) : 18;
    struct arena para_el_largo = nueva(altura);
    struct arena para_los_cortos = nueva(altura);
    struct nodo *largo = crea(&para_el_largo, altura);
    long nodos = 0;
    for (int a = 4; a <= altura; a += 2) {
        for (long i = 0; i < 1L << (altura - a + 4); i++) {
            nodos += cuenta(crea(&para_los_cortos, a));
            para_los_cortos.usados = 0;
        }
    }
    printf("%ld nodos\n", nodos + cuenta(largo));
    free(para_los_cortos.base);
    free(para_el_largo.base);
}
// endregion
