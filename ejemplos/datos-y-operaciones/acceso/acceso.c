#include <stddef.h>

struct cola { int primero, cuantos; };

// region: puntero
int cuantos_por_puntero(const struct cola *c) {
    return c->cuantos;
}
// endregion

// region: handle
extern struct cola *tabla[64];

int cuantos_por_handle(unsigned h) {
    if (h >= 64 || tabla[h] == nullptr) return -1;
    return tabla[h]->cuantos;
}
// endregion
