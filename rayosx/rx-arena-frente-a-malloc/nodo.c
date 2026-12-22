#include <stddef.h>
#include <stdlib.h>

struct nodo {
    struct nodo *siguiente;
    int particula;
};

struct arena {
    char *disponible;
    char *limite;
};

struct arena arena;

struct nodo *nodo_de_malloc(void) {
    return malloc(sizeof(struct nodo));
}

struct nodo *nodo_de_la_arena(void) {
    char *p = arena.disponible;
    if (arena.limite - p < 16) return nullptr;
    arena.disponible = p + 16;
    return (struct nodo *)p;
}
