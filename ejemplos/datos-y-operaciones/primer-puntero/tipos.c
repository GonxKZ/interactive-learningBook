#include <math.h>
#include <stdio.h>

int main(void) {
    double (*operacion)(double, double) = sqrt;
    printf("%.1f\n", operacion(9.0, 4.0));
}
