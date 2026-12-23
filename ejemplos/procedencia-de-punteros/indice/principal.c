#include <stdio.h>

extern int x[1], y[1];
int f(long i);

int main(void) {
    long i = y - x;
    printf("i=%ld, f devuelve %d, y[0]=%d\n", i, f(i), y[0]);
}
