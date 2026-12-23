#include <stdio.h>

// region: struct
typedef struct {
    int estado;          // por dónde se quedó
    int i, hasta;        // las variables que hacen falta al seguir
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
// endregion

int main(void) {
    cuenta c = empieza(3);
    while (sigue(&c)) printf("%d ", c.valor);
    printf("\nocupa %zu bytes\n", sizeof c);
}
