#include <stdint.h>
#include <stdio.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

enum { TAREAS = 3, PALABRAS = 2048 };
static _Alignas(16) uint64_t sitio[TAREAS][PALABRAS];
static uint64_t *cima[TAREAS], *cima_main;
static int turno, vivas = TAREAS;
static bool acabada[TAREAS];

// region: planificador
static void ceder(void) {
    int saliente = turno;
    if (vivas == 0) cambiar(&cima[saliente], cima_main);
    do {
        turno = (turno + 1) % TAREAS;
    } while (acabada[turno]);
    if (turno != saliente) cambiar(&cima[saliente], cima[turno]);
}

static void terminar(void) {
    acabada[turno] = true;
    vivas--;
    ceder();
}
// endregion

// region: tarea
static void cuenta_atras(void) {
    for (int quedan = 3 - turno; quedan > 0; quedan--) {
        printf("tarea %d, quedan %d\n", turno, quedan);
        ceder();
    }
    terminar();                 // volver con return no es posible
}
// endregion

int main(void) {
    for (int i = 0; i < TAREAS; i++) {
        uint64_t *c = sitio[i] + PALABRAS;
        *--c = 0;
        *--c = (uint64_t)cuenta_atras;
        for (int r = 0; r < 6; r++) *--c = 0;
        cima[i] = c;
    }
    cambiar(&cima_main, cima[0]);
    puts("todas han terminado");
}
