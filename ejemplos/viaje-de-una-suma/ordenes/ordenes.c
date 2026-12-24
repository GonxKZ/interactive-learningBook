#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: varios
// Un total para cada carril, y al final se juntan. Con uno solo es el bucle de siempre.
static float varios(const float *x, int n, int carriles) {
    float total[4096] = {0};
    for (int i = 0; i < n; i++) total[i % carriles] += x[i];
    float s = 0;
    for (int c = 0; c < carriles; c++) s += total[c];
    return s;
}
// endregion

// region: trozos
// Cada uno suma un trozo seguido, como si fueran hilos.
static float trozos(const float *x, int n, int cuantos) {
    float s = 0;
    for (int t = 0; t < cuantos; t++) s += varios(x + n / cuantos * t, n / cuantos, 1);
    return s;
}
// endregion

// region: parejas
static float parejas(const float *x, int n) {
    return n == 1 ? x[0] : parejas(x, n / 2) + parejas(x + n / 2, n / 2);
}
// endregion

static double exacta;

static void ver(const char *nombre, float s) {
    unsigned bits;
    memcpy(&bits, &s, sizeof bits);
    printf("%-22s %.1f  %08x  %+.1f\n", nombre, s, bits, s - exacta);
}

int main(void) {
    int n = 1 << 24;
    float *x = malloc(n * sizeof(float));
    unsigned z = 1;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;
        exacta += x[i];
    }
    printf("%-22s %.8f\n", "exacta", exacta);
    ver("en orden", varios(x, n, 1));
    ver("16 carriles", varios(x, n, 16));
    ver("8 trozos", trozos(x, n, 8));
    ver("4096 carriles", varios(x, n, 4096));
    ver("por parejas", parejas(x, n));
    ver("total en double", exacta);
}
