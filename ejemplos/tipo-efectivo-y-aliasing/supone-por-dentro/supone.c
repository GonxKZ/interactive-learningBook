#include <stdio.h>

int f(int *entero, float *real) {
    *entero = 1;
    *real = 0.0f;
    return *entero;
}

int main(void) {
    int x = 5;
    int devuelto = f(&x, (float *)&x);
    printf("f devuelve %d y x vale %d\n", devuelto, x);
}
