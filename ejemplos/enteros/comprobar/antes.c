#include <limits.h>
#include <stdckdint.h>
#include <stdio.h>

void sumar_cien(int x) {
    if (x > INT_MAX - 100) {
        printf("%d + 100 no cabe\n", x);
    } else {
        printf("%d + 100 = %d\n", x, x + 100);
    }
}

void sumar(int x, int y) {
    int suma;
    if (ckd_add(&suma, x, y)) {
        printf("%d + %d no cabe\n", x, y);
    } else {
        printf("%d + %d = %d\n", x, y, suma);
    }
}

int main(void) {
    sumar_cien(5);
    sumar_cien(INT_MAX);
    sumar(INT_MAX, -7);
    sumar(INT_MIN, -7);
}
