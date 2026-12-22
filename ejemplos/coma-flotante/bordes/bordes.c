#include <float.h>
#include <stdio.h>

int main(void) {
    double cero = 0.0;
    printf("DBL_MAX           %g\n", DBL_MAX);
    printf("DBL_MAX * 2       %g\n", DBL_MAX * 2);
    printf("DBL_MAX + 1       %g\n", DBL_MAX + 1);
    printf("1 / 0             %g\n", 1 / cero);
    printf("1 / -0            %g\n", 1 / -cero);
    printf("0 == -0           %d\n", cero == -cero);
    printf("1 / infinito      %g\n", 1 / (1 / cero));
    printf("1 / -infinito     %g\n", 1 / (1 / -cero));
}
