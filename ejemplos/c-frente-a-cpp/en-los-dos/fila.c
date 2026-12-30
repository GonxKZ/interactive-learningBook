#include <stdio.h>

int main(void) {
    int n = CUANTOS;
    int fila[n];
    fila[0] = 1;
    printf("%zu bytes en la pila\n", sizeof fila);
}
