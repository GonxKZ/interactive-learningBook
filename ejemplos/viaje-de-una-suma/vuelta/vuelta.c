#include <stdio.h>
#include <string.h>

static unsigned bits(float f) {
    unsigned b;
    memcpy(&b, &f, sizeof b);
    return b;
}

int main(void) {
    unsigned z = 1;
    float s = 0;
    int igual = 0;
    for (int i = 0; i < 1 << 24; i++) {
        z = z * 1664525 + 1013904223;
        float numero = (z >> 8) * 0x1p-24f, antes = s;
        s += numero;
        igual += s == antes;
        if (i == 9'999'999 || i == 10'000'000) {
            printf("x[%d]\n", i);
            printf("  había   %-14.1f %08x\n", antes, bits(antes));
            printf("  llega   %-14.10f %08x\n", numero, bits(numero));
            printf("  queda   %-14.1f %08x\n", s, bits(s));
        }
    }
    printf("veces que el total no se ha movido: %d\n", igual);
}
