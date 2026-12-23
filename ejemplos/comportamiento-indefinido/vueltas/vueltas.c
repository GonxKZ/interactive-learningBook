#include <limits.h>
#include <stdio.h>

long vueltas(int n) {
    long hechas = 0;
    for (int i = 0; i <= n; i++) hechas++;
    return hechas;
}

int main(void) { printf("%ld\n", vueltas(INT_MAX)); }
