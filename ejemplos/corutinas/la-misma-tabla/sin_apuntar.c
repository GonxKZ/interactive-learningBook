#include <stdio.h>

typedef struct { int estado, i; } cuenta;
typedef struct { int estado, fila; cuenta columna; } tabla;

static int sigue_cuenta(cuenta *c) {
    switch (c->estado) {
    case 0:
        for (c->i = 0; c->i < 3; c->i++) {
            c->estado = 1;
            return 1;
    case 1:;
        }
        c->estado = 2;
    }
    return 0;
}

static int sigue_tabla(tabla *t) {
    switch (t->estado) {
    case 0:
        for (t->fila = 0; t->fila < 2; t->fila++) {
            t->columna = (cuenta){0};
            while (sigue_cuenta(&t->columna)) return 1;      // antes hacía falta t->estado = 1
        }
        t->estado = 2;
    }
    return 0;
}

int main(void) {
    tabla t = {0};
    for (int vez = 0; vez < 4 && sigue_tabla(&t); vez++)
        printf("para: estado %d, fila %d, estado %d, i %d\n", t.estado, t.fila, t.columna.estado, t.columna.i);
}
