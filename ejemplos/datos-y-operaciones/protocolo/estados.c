#include "mensajes.h"

// region: struct
enum estado { ESPERA_CIFRA, ESPERA_LETRA };

struct conexion {
    enum estado estado;
    int faltan, tiene;
    char texto[9];
};
// endregion

// region: llega
void llega(struct conexion *c, int numero, char byte) {
    switch (c->estado) {
    case ESPERA_CIFRA:
        c->faltan = byte - '0';
        c->tiene = 0;
        c->estado = ESPERA_LETRA;
        break;
    case ESPERA_LETRA:
        c->texto[c->tiene++] = byte;
        if (--c->faltan == 0) {
            entregar(numero, c->texto, c->tiene);
            c->estado = ESPERA_CIFRA;
        }
        break;
    }
}
// endregion

// region: main
int main(void) {
    struct conexion c[2] = {0};
    const char *a = "4hola3sol", *b = "2no5adios";
    for (int i = 0; a[i] != '\0'; i++) {
        llega(&c[0], 0, a[i]);
        llega(&c[1], 1, b[i]);
    }
}
// endregion
