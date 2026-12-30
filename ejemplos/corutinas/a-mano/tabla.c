#include <stdio.h>

// La de cuenta.c.
typedef struct {
    int estado;
    int i, hasta;
    int valor;
} cuenta;

cuenta empieza(int hasta) { return (cuenta){.hasta = hasta}; }

int sigue(cuenta *c) {
    switch (c->estado) {
    case 0:
        for (c->i = 0; c->i < c->hasta; c->i++) {
            c->valor = c->i;
            c->estado = 1;
            return 1;
    case 1:;
        }
        c->estado = 2;
    }
    return 0;
}

// region: tabla
typedef struct {
    int estado;
    int fila, filas, columnas;
    cuenta columna;                  // la otra máquina, entera
} tabla;

int sigue_tabla(tabla *t) {
    switch (t->estado) {
    case 0:
        for (t->fila = 0; t->fila < t->filas; t->fila++) {
            t->columna = empieza(t->columnas);
            while (sigue(&t->columna)) {
                t->estado = 1;
                return 1;            // la de dentro ha parado, y esta también tiene que volver
    case 1:;
            }
        }
        t->estado = 2;
    }
    return 0;
}
// endregion

int main(void) {
    tabla t = {.filas = 2, .columnas = 3};
    while (sigue_tabla(&t)) printf("%d,%d ", t.fila, t.columna.valor);
    printf("\nocupa %zu bytes\n", sizeof t);
}
