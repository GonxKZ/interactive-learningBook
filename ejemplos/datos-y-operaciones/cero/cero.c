#include <stdio.h>

enum estado { ESPERA_CIFRA, ESPERA_LETRA };

struct conexion {
    enum estado estado;
    int faltan, tiene;
    char texto[9];
};

static void llega(struct conexion *c, char byte) {
    switch (c->estado) {
    case ESPERA_CIFRA:
        c->faltan = byte - '0';
        c->tiene = 0;
        c->estado = ESPERA_LETRA;
        break;
    case ESPERA_LETRA:
        c->texto[c->tiene++] = byte;
        if (--c->faltan == 0) {
            printf("mensaje: %.*s\n", c->tiene, c->texto);
            c->estado = ESPERA_CIFRA;
        }
        break;
    }
}

int main(void) {
    struct conexion c = {0};
    const char *bytes = "04hola3sol4hola";
    for (int i = 0; bytes[i] != '\0'; i++) llega(&c, bytes[i]);
    printf("faltan %d letras\n", c.faltan);
}
