#include <stdio.h>

long suma_hasta(long n, long llevo) {
    if (n == 0) return llevo;
    return suma_hasta(n - 1, llevo + n);
}

int main(void) {
    printf("%ld\n", suma_hasta(10'000'000, 0));
}
