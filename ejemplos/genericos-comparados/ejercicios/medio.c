#include <stdio.h>

typedef struct { int datos[8], hay; } Enteros;
void Enteros_meter(Enteros* p, int x) { p->datos[p->hay++] = x; }

int main(void) {
    Enteros notas = {};
    Enteros_meter(&notas, 7.5);
    printf("%d\n", notas.datos[0]);
}
