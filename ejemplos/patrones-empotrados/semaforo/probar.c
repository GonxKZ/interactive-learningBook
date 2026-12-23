#include "semaforo.h"
#include <stdio.h>

// region: probar
/** Lo que tiene que cumplir cualquier versión, desde todos los estados y con todos los eventos. */
static bool vale(Estado estado, Evento evento, Estado llega) {
    if (llega >= ESTADOS) return false;
    if (evento == AVERIA) return llega == INTERMITENTE;            // la avería manda siempre
    if (estado == INTERMITENTE) return llega == (evento == REPARADO ? ROJO : INTERMITENTE);
    if (evento == REPARADO) return llega == estado;                // sin avería no quiere decir nada
    return llega != VERDE || estado == VERDE || estado == ROJO;    // al verde solo se llega desde el rojo
}

int main(void) {
    static const char *nombres[EVENTOS] = {"tiempo", "avería", "reparado"};
    int probados = 0, fallos = 0;
    for (Estado estado = VERDE; estado < ESTADOS; estado++) {
        for (Evento evento = TIEMPO; evento < EVENTOS; evento++) {
            Estado llega = siguiente(estado, evento);
            probados++;
            if (vale(estado, evento, llega)) continue;
            fallos++;
            printf("mal: en %s, con «%s», pasa a %s\n", luces(estado), nombres[evento], luces(llega));
        }
    }
    printf("%d casos, %d fallos\n", probados, fallos);
}
// endregion
