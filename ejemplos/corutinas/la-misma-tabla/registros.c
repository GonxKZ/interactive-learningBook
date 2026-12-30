#define _GNU_SOURCE
#include "corutina.h"

[[gnu::noinline]] static void cuenta(void) {
    for (int i = 0; i < 3; i++) cede(i);
}

static void tabla(void *) {
    for (int fila = 0; fila < 2; fila++) cuenta();
}

int main(void) {
    corutina *c = crea(tabla, NULL);
    while (sigue(c)) {
        long *guardados = c->suya;   // %r15, %r14, %r13, %r12, %rbx y %rbp
        printf("para con un %d, y en el sitio de %%rbx hay un %ld\n", c->valor, guardados[4]);
    }
    tira(c);
}
