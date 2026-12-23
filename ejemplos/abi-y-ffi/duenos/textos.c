#define _GNU_SOURCE
#include "textos.h"
#include <stdio.h>
#include <stdlib.h>

static int vivos = 0;

char *describe(int casilla) {
    char *texto;
    if (asprintf(&texto, "casilla %d", casilla) < 0) return NULL;
    vivos++;
    return texto;
}

void describe_libera(char *texto) {
    if (texto) vivos--;
    free(texto);
}

int textos_vivos(void) { return vivos; }
