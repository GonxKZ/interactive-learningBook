#include <stdio.h>

int main(void) {
    float a = 0x1.000002p1f, b = 0x1.000002p0f, c = 0x1.000002p3f;
    float izquierda = (a + b) + c;
    float derecha = a + (b + c);
    printf("(a + b) + c = %a = %.7f\n", izquierda, izquierda);
    printf("a + (b + c) = %a = %.7f\n", derecha, derecha);
}
