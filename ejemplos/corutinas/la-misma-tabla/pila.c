#define _GNU_SOURCE
#include "corutina.h"

static void cuenta(void) {
    for (int i = 0; i < 3; i++) cede(i);
}

static void tabla(void *) {
    for (int fila = 0; fila < 2; fila++) cuenta();
}

// Sin optimizar, una función deja en su marco la dirección del marco de quien la ha llamado, y debajo, sus variables.
// La del último es uno de los seis registros que `cambia` ha metido en la pila.
typedef struct marco { struct marco *de_quien_llama; void *vuelve; } marco;
static int variable(marco *m) { return ((int *)m)[-1]; }
static long entre(void *abajo, void *arriba) { return (char *)arriba - (char *)abajo; }

static void lee(corutina *c) {
    enum { REGISTROS = 7 * 8 };
    marco *de_cede = ((marco **)c->suya)[5];
    marco *de_cuenta = de_cede->de_quien_llama, *de_tabla = de_cuenta->de_quien_llama;
    char *tope = c->memoria + PILA;
    printf("fila %d, i %d: ", variable(de_tabla), variable(de_cuenta));
    printf("arranca %ld, tabla %ld, cuenta %ld, cede %ld y los registros %d. En total, %ld bytes\n",
           entre(de_tabla + 1, tope), entre(de_cuenta, de_tabla), entre(de_cede, de_cuenta),
           entre(c->suya, de_cede + 1) - REGISTROS, REGISTROS, entre(c->suya, tope));
}

int main(void) {
    corutina *c = crea(tabla, NULL);
    while (sigue(c)) lee(c);
    tira(c);
}
