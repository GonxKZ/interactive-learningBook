#define _GNU_SOURCE
#include "corutina.h"

static void usa(char *borrador) { snprintf(borrador, 1000, "algo que solo hace falta antes de parar"); }

// La de la pila propia, con mil bytes más.
static void cuenta(void) {
    for (int i = 0; i < 3; i++) {
        char borrador[1000];
        usa(borrador);
        cede(i);
    }
}

static void tabla(void *) {
    for (int fila = 0; fila < 2; fila++) cuenta();
}

// Y la que está escrita a mano. El borrador es una variable corriente, que desaparece al volver.
typedef struct { int estado, i; } cuenta_a_mano;

static int sigue_cuenta(cuenta_a_mano *c) {
    switch (c->estado) {
    case 0:
        for (c->i = 0; c->i < 3; c->i++) {
            {
                char borrador[1000];
                usa(borrador);
            }
            c->estado = 1;
            return 1;
    case 1:;
        }
        c->estado = 2;
    }
    return 0;
}

int main(void) {
    corutina *c = crea(tabla, NULL);
    sigue(c);
    printf("en su pila hay %ld bytes\n", (long)(c->memoria + PILA - (char *)c->suya));
    tira(c);

    cuenta_a_mano m = {0};
    sigue_cuenta(&m);
    printf("a mano, la cuenta sigue ocupando %zu\n", sizeof m);
}
