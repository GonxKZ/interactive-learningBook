#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct cuenta {
    char titular[8];
    int saldo;
};

int main(void) {
    struct cuenta *cuenta = malloc(sizeof *cuenta);
    if (cuenta == NULL) return EXIT_FAILURE;
    strcpy(cuenta->titular, "Ana");
    cuenta->saldo = 120;
    struct cuenta *copia = cuenta;
    free(cuenta);
    cuenta = NULL;
    // copia sigue guardando la dirección de un bloque que ya no es del programa.
    printf("copia %s\n", copia == NULL ? "no apunta a nada" : "apunta a un bloque liberado");
    copia = NULL;
    return 0;
}
