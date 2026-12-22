#include <stdint.h>
#include <stdio.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

enum { TAREAS = 2, PALABRAS = 64 };
static const uint64_t PATRON = 0xA5A5A5A5A5A5A5A5;
static const char *nombre[TAREAS] = {"prudente", "glotona"};
static _Alignas(16) uint64_t sitio[TAREAS][PALABRAS];   // la 1 va justo encima de la 0
static uint64_t *cima[TAREAS], *cima_main;
static int hondura = 1;

// region: tareas
static void prudente(void) {
    for (;;) cambiar(&cima[0], cima_main);
}

static int bajar(int cuanto) {
    int parte = cuanto > 1 ? bajar(cuanto - 1) : 0;
    return parte + cuanto;
}

static void glotona(void) {
    for (;;) {
        bajar(hondura);                 // gasta pila, y la suelta al volver
        cambiar(&cima[1], cima_main);
    }
}
// endregion

static void nacer(int i, void (*funcion)(void)) {
    for (int p = 0; p < PALABRAS; p++) sitio[i][p] = PATRON;
    uint64_t *c = sitio[i] + PALABRAS;
    *--c = 0;
    *--c = (uint64_t)funcion;
    for (int r = 0; r < 6; r++) *--c = 0;
    cima[i] = c;
}

// region: revisar
static bool puntero_dentro(int i) {
    return cima[i] >= sitio[i] && cima[i] < sitio[i] + PALABRAS;
}

static int sin_estrenar(int i) {
    int palabras = 0;
    while (palabras < PALABRAS && sitio[i][palabras] == PATRON) palabras++;
    return palabras;
}
// endregion

int main(void) {
    setvbuf(stdout, nullptr, _IOLBF, 0);
    nacer(0, prudente);
    nacer(1, glotona);
    // region: turnos
    for (hondura = 1; hondura <= 16; hondura *= 4) {
        for (int i = TAREAS - 1; i >= 0; i--) {
            cambiar(&cima_main, cima[i]);
            printf("hondura %2d  %-8s  puntero %s, %2d palabras sin estrenar\n", hondura, nombre[i],
                   puntero_dentro(i) ? "dentro" : "FUERA", sin_estrenar(i));
        }
    }
    // endregion
}
