#include <stddef.h>
#include <stdio.h>

#define TOPE 1024

void copiar(int pedidos) {
    int cuantos = pedidos < TOPE ? pedidos : TOPE;
    size_t n = cuantos;
    printf("pide %5d, se copiarían %zu bytes\n", pedidos, n);
}

int main(void) {
    copiar(528);
    copiar(5000);
    copiar(-528);
}
