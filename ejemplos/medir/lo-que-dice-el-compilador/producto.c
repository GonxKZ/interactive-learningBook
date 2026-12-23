#include <stdio.h>

// volatile obliga a hacer la cuenta al ejecutar.
volatile double a = 1.0 + 0x1p-30, b = 1.0 - 0x1p-30;

int main(void) {
    double resto = a * b - 1.0;
    printf("resto = %g\n", resto);
}
