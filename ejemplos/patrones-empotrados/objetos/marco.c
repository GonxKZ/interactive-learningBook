#include "marco.h"
#include <stdio.h>

int ahora;

// region: publicar
void publicar(Objeto *para, int que, int dato) {
    if (para->hay == SITIOS) {
        printf("%4d ms  la cola de %s está llena\n", ahora, para->nombre);
        return;
    }
    para->cola[(para->primero + para->hay) % SITIOS] = (Evento){que, dato};
    para->hay++;
}
// endregion

// region: atender
/** Un evento, del objeto más urgente que tenga alguno. Dice si había algo que hacer. */
static bool atender_uno(void) {
    for (int i = 0; objetos[i] != NULL; i++) {
        Objeto *o = objetos[i];
        if (o->hay == 0) continue;
        Evento evento = o->cola[o->primero];
        o->primero = (o->primero + 1) % SITIOS;
        o->hay--;
        o->tratar(evento);                    // entero, antes de mirar otro
        return true;
    }
    return false;
}

void atender(void) { while (atender_uno()) {} }
// endregion

// region: despertador
void despertar_en(Objeto *quien, int ms) { quien->faltan = ms; }

/** Lo que hace la interrupción del temporizador. */
void un_milisegundo(void) {
    ahora++;
    for (int i = 0; objetos[i] != NULL; i++) {
        if (objetos[i]->faltan > 0 && --objetos[i]->faltan == 0) publicar(objetos[i], TIEMPO, 0);
    }
}
// endregion
