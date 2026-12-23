#include <limits.h>
#include <stdio.h>

int cabe_uno_mas(int cuenta) {
    return cuenta + 1 > cuenta;
}

int main(void) {
    printf("%d\n", cabe_uno_mas(INT_MAX));
}
