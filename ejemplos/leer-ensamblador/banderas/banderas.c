#include <limits.h>
#include <stdio.h>

long banderas(long a, long b);

static void compara(long a, long b) {
    long f = banderas(a, b);
    printf("%20ld con %-3ld ZF=%ld SF=%ld OF=%ld CF=%ld\n", a, b, f >> 6 & 1, f >> 7 & 1, f >> 11 & 1, f & 1);
}

int main(void) {
    compara(5, 5);
    compara(7, 3);
    compara(3, 7);
    compara(-1, 1);
    compara(LONG_MIN, 1);
}
