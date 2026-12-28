// Una cola como las de FreeRTOS. Al crearla se dice cuántos sitios tiene y
// cuánto mide cada uno, y lo que se envía se copia dentro.
#pragma once
#include <stddef.h>
#include <string.h>

// region: cola
typedef struct {
    unsigned char *memoria;
    size_t sitios, tamano, puestas, sacadas;
} cola;

static int envia(cola *c, const void *que) {
    if (c->puestas - c->sacadas == c->sitios) return 0;
    memcpy(c->memoria + c->puestas++ % c->sitios * c->tamano, que,
           c->tamano);
    return 1;
}
static int recibe(cola *c, void *donde) {
    if (c->puestas == c->sacadas) return 0;
    memcpy(donde, c->memoria + c->sacadas++ % c->sitios * c->tamano,
           c->tamano);
    return 1;
}
// endregion
