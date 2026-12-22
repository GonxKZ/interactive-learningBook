#include <stdio.h>

/* Dice a qué instrucción va a volver. */
[[gnu::noinline]] long doble(long x) {
    printf("volveré a %p\n", __builtin_return_address(0));
    return 2 * x;
}

int main(void) {
    long a = doble(4);
    long b = doble(5);
    printf("%ld %ld\n", a, b);
}
