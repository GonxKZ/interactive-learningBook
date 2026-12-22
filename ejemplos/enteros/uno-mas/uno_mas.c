#include <limits.h>
#include <stdio.h>

void sumar_uno(int x) {
    printf("%d + 1 = %d, ¿es mayor? %s\n", x, x + 1, x + 1 > x ? "sí" : "no");
}

int main(void) {
    sumar_uno(41);
    sumar_uno(INT_MAX);
}
