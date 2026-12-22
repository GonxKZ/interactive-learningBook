#include <stdio.h>

long f(long *a, long long *b) {
    *a = 1;
    *b = 2;
    return *a;
}

int main(void) {
    long x = 0;
    long devuelto = f(&x, (long long *)&x);
    printf("f devuelve %ld y x vale %ld\n", devuelto, x);
}
