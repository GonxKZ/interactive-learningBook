#include <stdbit.h>
#include <stdio.h>
#include <string.h>
#include "sumador.h"

// region: puerta
static cables antes[2000];  // lo que daba cada puerta en la otra vuelta
static int paso, puertas[PARTES], cambian[PARTES];

static cables nand(cables a, cables b) {
    cables sale = ~(a & b) & ancho;
    puertas[parte] += stdc_count_ones(ancho);
    cambian[parte] += stdc_count_ones(sale ^ antes[paso]);
    antes[paso++] = sale;
    return sale;
}
// endregion

static void fila(const char *que, const int cuantas[PARTES]) {
    int todas = 0;
    for (int i = 0; i < PARTES; i++) todas += cuantas[i];
    printf("%-24s%7d%9d%9d%8d%11d\n", que, todas, cuantas[ORDENAR],
           cuantas[ALINEAR], cuantas[SUMAR], cuantas[REDONDEAR]);
}

int main(void) {
    unsigned z = 1;
    float s = 0;
    long suman[PARTES] = {};
    puts("                          todas  ordenar  alinear   sumar  redondear");
    for (int i = 0; i < 11'000'000; i++) {
        z = z * 1664525 + 1013904223;
        float numero = (z >> 8) * 0x1p-24f;
        if (i >= 9'999'999) {
            cables total, x;
            memcpy(&total, &s, sizeof total);
            memcpy(&x, &numero, sizeof x);
            paso = 0;
            memset(puertas, 0, sizeof puertas);
            memset(cambian, 0, sizeof cambian);
            sumar(total, x);
        }
        if (i == 10'000'000) {
            fila("puertas NAND", puertas);
            fila("cambian con x[10000000]", cambian);
        }
        if (i >= 10'000'000)
            for (int k = 0; k < PARTES; k++) suman[k] += cambian[k];
        s += numero;
    }
    for (int k = 0; k < PARTES; k++)
        cambian[k] = (suman[k] + 500'000) / 1'000'000;
    fila("media de 1000000 vueltas", cambian);
}
