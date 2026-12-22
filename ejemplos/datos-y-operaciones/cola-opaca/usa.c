#include "cola.h"
#include <stdio.h>

// region: main
int main(void) {
    struct cola *c = cola_crear();
    if (c == nullptr) return 1;
    int puestos = 0, dato;
    while (puestos < 6 && cola_poner(c, 10 * puestos)) puestos++;
    printf("han entrado %d:", puestos);
    while (cola_sacar(c, &dato)) printf(" %d", dato);
    printf("\n");
    cola_destruir(c);
}
// endregion
