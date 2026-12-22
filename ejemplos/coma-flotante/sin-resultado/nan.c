#include <math.h>
#include <stdio.h>

void comparar(double x) {
    printf("x == x es %d, x != x es %d\n", x == x, x != x);
    printf("x < 1 es %d, x >= 1 es %d\n", x < 1, x >= 1);
    printf("isnan(x) es %d\n", isnan(x) != 0);
}

int main(void) {
    double cero = 0.0, infinito = 1 / cero;
    printf("0 / 0        %g\n", cero / cero);
    printf("0 * inf      %g\n", cero * infinito);
    printf("inf - inf    %g\n", infinito - infinito);
    printf("raiz de -1   %g\n", sqrt(cero - 1));
    printf("0 / 0 + 1    %g\n", cero / cero + 1);
    comparar(cero / cero);
}
