#include <stdio.h>

// region: funciones
static double suma(double a, double b) { return a + b; }
static double producto(double a, double b) { return a * b; }
// endregion

// region: main
int main(void) {
    double (*operacion)(double, double) = suma;
    printf("%.1f\n", operacion(3.0, 4.0));
    operacion = producto;
    printf("%.1f\n", operacion(3.0, 4.0));
}
// endregion
