#include "cola.h"
#include <stdlib.h>

// region: representacion
enum { CABEN = 4 };

struct cola {
    int datos[CABEN];
    int primero, cuantos;
};
// endregion

struct cola *cola_crear(void) { return calloc(1, sizeof(struct cola)); }

// region: poner
static int lugar(int i) { return i % CABEN; }

bool cola_poner(struct cola *c, int dato) {
    if (c->cuantos == CABEN) return false;
    c->datos[lugar(c->primero + c->cuantos)] = dato;
    c->cuantos++;
    return true;
}
// endregion

bool cola_sacar(struct cola *c, int *dato) {
    if (c->cuantos == 0) return false;
    *dato = c->datos[c->primero];
    c->primero = lugar(c->primero + 1);
    c->cuantos--;
    return true;
}

void cola_destruir(struct cola *c) { free(c); }
