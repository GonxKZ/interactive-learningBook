#include <stdio.h>

int f_int(int n) { return 2 * n; }
double f_double(double n) { return 2 * n; }

#define f(n) _Generic(n, \
    int: f_int, \
    double: f_double)(n)

int main(void) {
    printf("%d\n", f(2));
    printf("%g\n", f(0.75));
}
