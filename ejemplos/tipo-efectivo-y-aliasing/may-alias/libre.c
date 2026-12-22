#include <stdio.h>

typedef float __attribute__((may_alias)) real_libre;

int f(int *entero, real_libre *real) {
    *entero = 1;
    *real = 0.0f;
    return *entero;
}

int main(void) {
    int x = 5;
    int devuelto = f(&x, (real_libre *)&x);
    printf("f devuelve %d y x vale %d\n", devuelto, x);
}
