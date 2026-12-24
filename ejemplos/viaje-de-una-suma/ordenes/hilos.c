#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 1 << 24;
    float *x = malloc(n * sizeof(float)), vistos[200];
    unsigned z = 1;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;
    }
    int distintos = 0;
    for (int vez = 0; vez < 200; vez++) {
        float s = 0;
        // region: suma
        #pragma omp parallel for simd reduction(+ : s) num_threads(8)
        for (int i = 0; i < n; i++) s += x[i];
        // endregion
        int k = 0;
        while (k < distintos && vistos[k] != s) k++;
        if (k == distintos) vistos[distintos++] = s;
    }
    printf("ocho hilos, 200 veces, %d resultados:", distintos);
    for (int k = 0; k < distintos; k++) printf(" %.1f", vistos[k]);
    printf("\n");
}
