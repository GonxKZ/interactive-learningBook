#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    double x = argc > 1 ? atof(argv[1]) : 0;
    double cociente = x / x;
    printf("isnan(0 / 0): %d\n", isnan(cociente) != 0);
    printf("0 / 0 es igual a sí mismo: %d\n", cociente == cociente);
}
