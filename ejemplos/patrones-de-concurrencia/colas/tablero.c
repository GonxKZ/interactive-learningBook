// Un tablero de ajedrez electrónico. El sensor apunta las jugadas y la
// pantalla las enseña cuando le da tiempo.
#include <stdio.h>

#include "cola.h"

typedef struct {
    char de[3], a[3];
} jugada;

static const char *partida[] = {"e2e4", "e7e5", "g1f3"};

// region: sensor
static jugada lee_el_tablero(int i) {
    return (jugada){{partida[i][0], partida[i][1], 0},
                    {partida[i][2], partida[i][3], 0}};
}

static void con_copia(cola *c) {
    for (int i = 0; i < 3; ++i) {
        jugada j = lee_el_tablero(i);
        envia(c, &j);  // se copian los seis bytes
    }
}

static void con_puntero(cola *c) {
    static jugada j;
    for (int i = 0; i < 3; ++i) {
        j = lee_el_tablero(i);
        jugada *p = &j;
        envia(c, &p);  // se copian ocho bytes, los de la dirección
    }
}
// endregion

int main(void) {
    static unsigned char a[4 * sizeof(jugada)], b[4 * sizeof(jugada *)];
    cola copias = {a, 4, sizeof(jugada), 0, 0};
    cola punteros = {b, 4, sizeof(jugada *), 0, 0};
    con_copia(&copias);
    con_puntero(&punteros);

    // region: pantalla
    jugada j, *p;
    printf("con copias:  ");
    while (recibe(&copias, &j)) printf(" %s-%s", j.de, j.a);
    printf("\ncon punteros:");
    while (recibe(&punteros, &p)) printf(" %s-%s", p->de, p->a);
    printf("\n");
    // endregion
}
