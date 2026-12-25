#include <omp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: suma
enum { TROZOS = 256 };

static float suma(const float *x, int n, int hilos) {
    float total[TROZOS];
    int largo = n / TROZOS;
    #pragma omp parallel for num_threads(hilos)
    for (int t = 0; t < TROZOS; t++) {
        float s = 0;
        for (int i = t * largo; i < (t + 1) * largo; i++) s += x[i];
        total[t] = s;
    }
    float s = 0;
    for (int t = 0; t < TROZOS; t++) s += total[t];
    return s;
}
// endregion

int main(void) {
    int n = 1 << 24;
    float *x = malloc(n * sizeof(float));
    unsigned z = 1;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;
    }
    for (int hilos = 1; hilos <= 16; hilos *= 2) {
        float s = suma(x, n, hilos);
        unsigned bits;
        memcpy(&bits, &s, sizeof bits);
        printf("%2d hilos: %.1f  %08x\n", hilos, s, bits);
    }
}
