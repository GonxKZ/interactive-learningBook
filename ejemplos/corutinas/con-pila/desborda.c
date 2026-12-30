#define _GNU_SOURCE
#include "corutina.h"

// region: funciones
static void guarda(void *) {             // tiene mil notas, todas un 7, y dice cuántas lo siguen siendo
    volatile int notas[1000];
    for (int i = 0; i < 1000; i++) notas[i] = 7;
    for (;;) {
        int bien = 0;
        for (int i = 0; i < 1000; i++) bien += notas[i] == 7;
        cede(bien);
    }
}

static int baja(int niveles) {           // cada nivel gasta algo más de mil bytes
    volatile char hueco[1000];
    for (int i = 0; i < 1000; i++) hueco[i] = 'x';
    return niveles == 0 ? 0 : 1 + baja(niveles - 1) + (hueco[niveles] != 'x');
}

static void honda(void *) { cede(baja(64)); }
// endregion

int main(int argc, char **) {
    enum { CUANTAS = 100, HONDA = 50 };
    corutina *c[CUANTAS];
    for (int i = 0; i < CUANTAS; i++) {
        c[i] = crea(i == HONDA ? honda : guarda, NULL);
        if (argc > 1) mprotect(c[i]->memoria, 4096, PROT_NONE);
    }
    int bien = 0;
    for (int i = 0; i < CUANTAS; i++) {
        if (i == HONDA) continue;
        sigue(c[i]);
        bien += c[i]->valor == 1000;
    }
    printf("%d corutinas tienen bien sus mil notas\n", bien);
    fflush(stdout);

    sigue(c[HONDA]);
    printf("la otra ha bajado %d niveles y ha vuelto sin ningún error\n", c[HONDA]->valor);

    for (int i = 0; i < CUANTAS; i++) {
        if (i == HONDA) continue;
        sigue(c[i]);
        if (c[i]->valor != 1000) printf("a una de las 99 solo le quedan bien %d\n", c[i]->valor);
    }
}
