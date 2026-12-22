#include <stdio.h>

// Cada llamada deja su marco en la pila hasta que la de dentro le devuelve el resto de la suma.
static long sumar_hasta(int n) {
    if (n == 0) return 0;
    return n + sumar_hasta(n - 1);
}

int main(void) {
    long total = sumar_hasta(30);
    printf("%ld\n", total);
    return 0;
}
