#include <stdio.h>

int f(int n) { return 2 * n; }
double f(double n) { return 2 * n; }

int main(void) {
    printf("%g\n", (double)f(3L));
}
