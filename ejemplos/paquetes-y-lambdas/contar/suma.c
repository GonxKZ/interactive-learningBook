#include <stdarg.h>
#include <stdio.h>

int sumar(int cuantos, ...) {
    va_list resto;
    va_start(resto, cuantos);
    int total = 0;
    for (int i = 0; i < cuantos; i++) total += va_arg(resto, int);
    va_end(resto);
    return total;
}

int main(void) {
    printf("%d\n", sumar(3, 1, 2, 3));
    printf("%d\n", sumar(3, 1, 2.5, 3));
}
