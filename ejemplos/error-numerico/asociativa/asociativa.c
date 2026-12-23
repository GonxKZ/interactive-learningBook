#include <stdio.h>

int main(void) {
    float a = 0.1f, b = 0.2f, c = 1.2f;
    float izquierda = (a + b) + c;
    float derecha = a + (b + c);
    printf("(a + b) + c = %.7f, ¿es 1,5? %s\n", izquierda, izquierda == 1.5f ? "sí" : "no");
    printf("a + (b + c) = %.7f, ¿es 1,5? %s\n", derecha, derecha == 1.5f ? "sí" : "no");
    printf("exacta      = %.10f\n", (double)a + b + c);
}
