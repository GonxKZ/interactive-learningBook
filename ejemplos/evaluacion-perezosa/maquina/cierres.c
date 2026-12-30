#include <stdio.h>

// region: cierre
// Todo lo que hay en la memoria de esta máquina: una dirección de código y unos campos.
typedef struct cierre cierre;
struct cierre {
    long (*codigo)(cierre *);
    union {
        long valor;
        cierre *campo[2];
    };
};

static long entra(cierre *c) { return c->codigo(c); }
// endregion

// region: codigos
static long ya_esta(cierre *c) { return c->valor; }

static long suma(cierre *c) {
    puts("  suma");
    long resultado = entra(c->campo[0]) + entra(c->campo[1]);
    c->codigo = ya_esta;
    c->valor = resultado;
    return resultado;
}
// endregion

// region: uso
int main(void) {
    cierre tres = {.codigo = ya_esta, .valor = 3};
    cierre cuatro = {.codigo = ya_esta, .valor = 4};
    cierre s = {.codigo = suma, .campo = {&tres, &cuatro}};
    cierre doble = {.codigo = suma, .campo = {&s, &s}};

    printf("cada cierre ocupa %zu bytes\n", sizeof(cierre));
    puts("primera vez que se pide doble");
    printf("  %ld\n", entra(&doble));
    puts("segunda vez");
    printf("  %ld\n", entra(&doble));
}
// endregion
