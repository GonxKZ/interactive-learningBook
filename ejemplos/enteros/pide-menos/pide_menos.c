#include <stddef.h>
#include <stdio.h>

#define HUECOS 300

void leer(int pedidas) {
    int cuantas = pedidas < HUECOS ? pedidas : HUECOS;
    size_t n = cuantas;
    printf("pide %4d, leería %zu\n", pedidas, n);
}

int main(void) {
    leer(120);
    leer(4000);
    leer(-1);
}
