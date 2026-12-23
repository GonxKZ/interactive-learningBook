#include <stdio.h>
#include <stdlib.h>
#include <string.h>

long suma_hasta(long n);
long suma_y_sigue(long n, long llevo);

int main(int argc, char *argv[]) {
    if (argc < 3) return 1;
    long n = atol(argv[2]);
    printf("%ld\n", strcmp(argv[1], "de-cola") == 0 ? suma_y_sigue(n, 0) : suma_hasta(n));
}
