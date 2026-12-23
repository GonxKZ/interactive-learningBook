#include <stdio.h>

#define CUADRADO(x) x * x
#define CUADRADO_BIEN(x) ((x) * (x))

int main(void) {
    printf("%d\n", CUADRADO(1 + 2));
    printf("%d\n", CUADRADO_BIEN(1 + 2));
}
