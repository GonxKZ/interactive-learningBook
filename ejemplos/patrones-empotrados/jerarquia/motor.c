#include "motor.h"

const Estado *actual;

// region: ir
static bool contiene(const Estado *grande, const Estado *estado) {
    while (estado != NULL && estado != grande) estado = estado->madre;
    return estado != NULL;
}

/** Entra en `estado`, y antes en los que lo contienen, hasta llegar a `desde`. */
static void bajar(const Estado *desde, const Estado *estado) {
    if (estado == desde) return;
    bajar(desde, estado->madre);
    estado->entrar();
}

static void ir_a(const Estado *destino) {
    const Estado *comun = actual;
    while (comun != NULL && !contiene(comun, destino)) {
        comun->salir();
        comun = comun->madre;
    }
    bajar(comun, destino);
    while (destino->inicial != NULL) {
        destino = destino->inicial;
        destino->entrar();
    }
    actual = destino;
}
// endregion

// region: procesar
void procesar(Evento evento) {
    const Estado *destino = NULL;
    for (const Estado *quien = actual; quien != NULL && destino == NULL; quien = quien->madre) {
        destino = quien->tratar(evento);
    }
    if (destino != NULL) ir_a(destino);       // si no lo quiere nadie, se olvida
}
// endregion

void empezar(const Estado *primero) { ir_a(primero); }
