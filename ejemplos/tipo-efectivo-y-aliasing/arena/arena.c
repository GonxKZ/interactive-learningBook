#include <stdio.h>

alignas(int) static unsigned char caja[4];

int main(void) {
    int *entero = (int *)caja;
    *entero = 7;
    printf("como int: %d\n", *entero);
    printf("primer byte: %d\n", caja[0]);
}
