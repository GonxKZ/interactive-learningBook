#include "mensajes.h"

// region: struct
struct conexion {
    void (*siguiente)(struct conexion *, int numero, char byte);
    int faltan, tiene;
    char texto[9];
};
// endregion

// region: funciones
static void letra(struct conexion *c, int numero, char byte);

static void cifra(struct conexion *c, int, char byte) {
    c->faltan = byte - '0';
    c->tiene = 0;
    c->siguiente = letra;
}

static void letra(struct conexion *c, int numero, char byte) {
    c->texto[c->tiene++] = byte;
    if (--c->faltan > 0) return;
    entregar(numero, c->texto, c->tiene);
    c->siguiente = cifra;
}
// endregion

int main(void) {
    struct conexion c[2] = {{.siguiente = cifra}, {.siguiente = cifra}};
    const char *a = "4hola3sol", *b = "2no5adios";
    for (int i = 0; a[i] != '\0'; i++) {
        c[0].siguiente(&c[0], 0, a[i]);
        c[1].siguiente(&c[1], 1, b[i]);
    }
}
