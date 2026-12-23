#include "nodo.h"
#include <stdio.h>

// region: numero
struct numero {
    struct nodo base;
    double n;
};

static double valor_de_numero(const struct nodo *este) {
    return ((const struct numero *)este)->n;
}

static void escribir_numero(const struct nodo *este) {
    printf("%g\n", valor_de_numero(este));
}

static const struct operaciones TABLA_DE_NUMERO = {valor_de_numero, escribir_numero};
// endregion

// region: usar
int main(void) {
    struct numero dos = {{&TABLA_DE_NUMERO, 1}, 2};
    printf("mide %zu bytes y vale %g\n", sizeof dos, calcular(&dos.base));
}
// endregion
