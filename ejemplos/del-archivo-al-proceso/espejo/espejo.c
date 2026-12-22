#include <stdlib.h>
#include "donde.h"

const int siete = 7;
int contador = 42;
int cero;

int main(void) {
    int local = 1;
    int *pedida = malloc(sizeof *pedida);
    donde("main", (void *)main);
    donde("siete", &siete);
    donde("contador", &contador);
    donde("cero", &cero);
    donde("pedida", pedida);
    donde("printf", (void *)printf);
    donde("local", &local);
    free(pedida);
}
