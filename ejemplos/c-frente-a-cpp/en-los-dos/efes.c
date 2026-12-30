#include <stdio.h>

int f(int n) { return 2 * n; }
double f(double n) { return 2 * n; }

int main(void) {
    printf("%d\n", f(2));
    printf("%g\n", f(0.75));
}
