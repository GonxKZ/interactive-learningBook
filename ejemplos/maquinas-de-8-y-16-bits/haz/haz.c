#include <stdio.h>

enum { ALTO = 12, ANCHO = 24 };
static char memoria[ALTO][ANCHO + 1];
static char visto[ALTO][ANCHO + 1];

// Deja la línea y con una barra de cuatro casillas en la columna x.
static void pintar(int y, int x) {
    for (int i = 0; i < ANCHO; i++)
        memoria[y][i] = i >= x && i < x + 4 ? '#' : '.';
}

int main(void) {
    for (int y = 0; y < ALTO; y++) pintar(y, 4);

    // region: carrera
    // En cada turno el monitor lee una línea. El programa empieza a
    // mover la barra en el turno 4, y escribe tres líneas por turno.
    for (int turno = 0; turno < ALTO; turno++) {
        for (int i = 0; i < 3; i++) {
            int y = (turno - 4) * 3 + i;
            if (y >= 0 && y < ALTO) pintar(y, 14);
        }
        for (int i = 0; i < ANCHO; i++)
            visto[turno][i] = memoria[turno][i];
    }
    // endregion

    puts("lo que se ve               lo que hay al final");
    for (int y = 0; y < ALTO; y++)
        printf("%s   %s\n", visto[y], memoria[y]);
}
