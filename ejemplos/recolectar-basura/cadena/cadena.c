#include <stdio.h>
#include <stdlib.h>

struct nodo {
    struct nodo *uno, *otro;
    int marcado;
};

// region: a-la-vez
static long marca(struct nodo *n) {
    if (n == NULL || n->marcado) return 0;
    n->marcado = 1;
    return 1 + marca(n->uno) + marca(n->otro);
}
// endregion

// region: con-lista
static struct nodo **pendientes;
static size_t caben, hay;

static void pinta(struct nodo *n) {
    if (n == NULL || n->marcado) return;
    n->marcado = 1;
    if (hay == caben) {
        caben = caben * 2 + 16;
        pendientes = realloc(pendientes, caben * sizeof *pendientes);
        if (pendientes == NULL) abort();
    }
    pendientes[hay++] = n;
}

static long marca_con_lista(struct nodo *raiz) {
    long marcados = 0;
    pinta(raiz);
    while (hay > 0) {
        struct nodo *n = pendientes[--hay];
        pinta(n->uno);
        pinta(n->otro);
        marcados++;
    }
    return marcados;
}
// endregion

int main(int argc, char **argv) {
    long cuantos = atol(argv[1]);
    struct nodo *lista = NULL;
    for (long i = 0; i < cuantos; i++) {
        struct nodo *nuevo = calloc(1, sizeof *nuevo);
        if (nuevo == NULL) abort();
        nuevo->uno = lista;
        lista = nuevo;
    }
    printf("%ld marcados\n", argc > 2 ? marca_con_lista(lista) : marca(lista));
}
