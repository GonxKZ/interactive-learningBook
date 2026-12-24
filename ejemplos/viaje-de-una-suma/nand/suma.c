#include <stdio.h>
#include <string.h>
#include "sumador.h"

// region: puerta
static hilos nand(hilos a, hilos b) {
    return ~(a & b) & ancho;
}
// endregion

int main(void) {
    unsigned z = 1;
    hilos s = 0;
    for (int i = 0; i < 1 << 24; i++) {
        z = z * 1664525 + 1013904223;
        float numero = (z >> 8) * 0x1p-24f;
        hilos x;
        memcpy(&x, &numero, sizeof x);
        s = sumar(s, x);
    }
    float total;
    memcpy(&total, &s, sizeof total);
    printf("NAND     %-18.1f %08x\n", total, s);
}
