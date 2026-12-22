#include <stdio.h>
#include <stdlib.h>

[[gnu::noinline]] long baja(long n) {
    volatile char hueco[80];
    hueco[0] = 1;
    if (n == 0) return 0;
    return baja(n - 1) + hueco[0];
}

int main(int argc, char *argv[]) {
    long n = argc > 1 ? atol(argv[1]) : 1;
    printf("%ld llamadas, ida y vuelta\n", baja(n));
}
