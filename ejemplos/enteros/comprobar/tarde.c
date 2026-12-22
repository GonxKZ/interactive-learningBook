#include <limits.h>
#include <stdio.h>

void sumar_cien(int x) {
    int suma = x + 100;
    if (suma < x) {
        printf("%d + 100 no cabe\n", x);
    } else {
        printf("%d + 100 = %d\n", x, suma);
    }
}

int main(void) {
    sumar_cien(5);
    sumar_cien(INT_MAX);
}
