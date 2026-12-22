#include <limits.h>
#include <stdio.h>

void sumar_cien(int x) {
    if (x + 100 < x) {
        printf("%d + 100 no cabe\n", x);
    } else {
        printf("%d + 100 = %d\n", x, x + 100);
    }
}

int main(void) {
    sumar_cien(5);
    sumar_cien(INT_MAX);
}
