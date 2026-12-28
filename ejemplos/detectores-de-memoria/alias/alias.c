#include <stdio.h>

int poner(int *entero, float *decimal) {
    *entero = 1;
    *decimal = 0;
    return *entero;
}

int main() {
    int x = 5;
    int devuelto = poner(&x, (float *)&x);
    printf("devuelve %d y x vale %d\n", devuelto, x);
}
