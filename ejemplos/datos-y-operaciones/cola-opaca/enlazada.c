#include "cola.h"
#include <stdlib.h>

// region: representacion
struct nodo {
    int dato;
    struct nodo *siguiente;
};

struct cola {
    struct nodo *primero, *ultimo;
};
// endregion

struct cola *cola_crear(void) { return calloc(1, sizeof(struct cola)); }

bool cola_poner(struct cola *c, int dato) {
    struct nodo *n = malloc(sizeof *n);
    if (n == nullptr) return false;
    *n = (struct nodo){.dato = dato};
    if (c->primero == nullptr) c->primero = n;
    else c->ultimo->siguiente = n;
    c->ultimo = n;
    return true;
}

bool cola_sacar(struct cola *c, int *dato) {
    struct nodo *n = c->primero;
    if (n == nullptr) return false;
    *dato = n->dato;
    c->primero = n->siguiente;
    free(n);
    return true;
}

void cola_destruir(struct cola *c) {
    int dato;
    while (cola_sacar(c, &dato)) {}
    free(c);
}
