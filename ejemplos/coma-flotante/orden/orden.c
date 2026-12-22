#include <stdint.h>
#include <stdio.h>
#include <string.h>

uint64_t patron(double x) {
    uint64_t bits;
    memcpy(&bits, &x, sizeof bits);
    return bits;
}

int main(void) {
    double lista[] = {0.0, 5e-324, 1e-300, 0.1, 0.5, 1.0, 1.5, 2.0, 1e300, 1 / 0.0};
    for (int i = 0; i < 10; i++) printf("%016lx %g\n", patron(lista[i]), lista[i]);

    int discrepan = 0;
    for (int i = 0; i < 10; i++)
        for (int j = 0; j < 10; j++)
            discrepan += (lista[i] < lista[j]) != (patron(lista[i]) < patron(lista[j]));
    printf("parejas que discrepan: %d\n", discrepan);
}
