#include <stdio.h>

// region: struct
typedef struct { int estado, i; } cuenta;
typedef struct { int estado, fila; cuenta columna; } tabla;
// endregion

int sigue_cuenta(cuenta *c) {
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

int sigue_tabla(tabla *t) {
    switch (t->estado) {
    case 0:
        for (t->fila = 0; t->fila < 2; t->fila++) {
            t->columna = (cuenta){0};
            while (sigue_cuenta(&t->columna)) {
                t->estado = 1;
                return 1;
    case 1:;
            }
        }
        t->estado = 2;
    }
    return 0;
}

static void escribe(const char *cuando, const tabla *t) {
    printf("%s: estado %d, fila %d, estado %d, i %d\n", cuando, t->estado, t->fila, t->columna.estado, t->columna.i);
}

int main(void) {
    tabla t = {0};
    printf("ocupa %zu bytes\n", sizeof t);
    escribe("sin empezar", &t);
    while (sigue_tabla(&t)) escribe("para", &t);
    escribe("acabada", &t);
    printf("si se la llama otra vez, contesta %d\n", sigue_tabla(&t));
}
