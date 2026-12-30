#include <stdio.h>
#include <stdlib.h>

typedef struct cierre cierre;
struct cierre {
    long (*codigo)(cierre *);
    union {
        long valor;
        cierre *campo[2];
    };
};

static long entra(cierre *c) { return c->codigo(c); }
static long ya_esta(cierre *c) { return c->valor; }

// region: agujero
static long en_ello(cierre *) {
    printf("  esta cuenta se necesita a sí misma\n");
    exit(1);
}

static long suma(cierre *c) {
    puts("  empieza una suma");
    cierre *uno = c->campo[0], *otro = c->campo[1];
    c->codigo = en_ello;
    long resultado = entra(uno) + entra(otro);
    c->codigo = ya_esta;
    c->valor = resultado;
    return resultado;
}
// endregion

// region: uso
int main(void) {
    cierre uno = {.codigo = ya_esta, .valor = 1};
    cierre a = {.codigo = suma, .campo = {&uno, &a}};
    puts("a = 1 + a");
    printf("  %ld\n", entra(&a));
}
// endregion
