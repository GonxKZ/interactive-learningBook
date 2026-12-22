#include <stdint.h>
#include <stdio.h>

int main(void) {
    int x = 1;
    uintptr_t n = (uintptr_t)&x;
    n |= 1;                              // el bit más bajo está libre
    int marcado = n & 1;
    int *p = (int *)(n & ~(uintptr_t)1);
    *p = 11;
    printf("marcado=%d x=%d\n", marcado, x);
}
