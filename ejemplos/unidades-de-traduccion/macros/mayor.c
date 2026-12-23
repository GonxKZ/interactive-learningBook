#include <stdio.h>

#define MAYOR(a, b) ((a) > (b) ? (a) : (b))

static inline int mayor(int a, int b) { return a > b ? a : b; }

int main(void) {
    int edad = 5;
    int m = MAYOR(edad++, 3);
    printf("macro:   %d, y la edad queda en %d\n", m, edad);
    edad = 5;
    m = mayor(edad++, 3);
    printf("función: %d, y la edad queda en %d\n", m, edad);
}
