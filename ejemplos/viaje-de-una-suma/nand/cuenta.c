#include <stdbit.h>
#include <stdio.h>
#include <string.h>
#include "sumador.h"

// region: puerta
static cables antes[2000];  // lo que daba cada puerta en la otra vuelta
static int paso, puertas, cambian;

static cables nand(cables a, cables b) {
    cables sale = ~(a & b) & ancho;
    puertas += stdc_count_ones(ancho);
    cambian += stdc_count_ones(sale ^ antes[paso]);
    antes[paso++] = sale;
    return sale;
}
// endregion

int main(void) {
    unsigned z = 1;
    float s = 0;
    long todas = 0;
    for (int i = 0; i < 11'000'000; i++) {
        z = z * 1664525 + 1013904223;
        float numero = (z >> 8) * 0x1p-24f;
        if (i >= 9'999'999) {
            cables total, x;
            memcpy(&total, &s, sizeof total);
            memcpy(&x, &numero, sizeof x);
            paso = puertas = cambian = 0;
            sumar(total, x);
            if (i >= 10'000'000) todas += cambian;
            if (i == 10'000'000) {
                printf("puertas NAND: %d, ", puertas);
                printf("transistores: %d\n", 4 * puertas);
                printf("puertas que cambian al llegar x[%d]: ", i);
                printf("%d\n", cambian);
            }
        }
        s += numero;
    }
    printf("de media, en un millón de vueltas: %ld\n", todas / 1'000'000);
}
