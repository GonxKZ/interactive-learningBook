#include <stdlib.h>
#include "lista.h"

static float en_orden(const float *x, int n) {
    float s = 0;
    for (int i = 0; i < n; i++) s += x[i];
    return s;
}

// region: permiso
static float con_permiso(const float *x, int n) {
    float s = 0;
    #pragma omp simd reduction(+ : s)
    for (int i = 0; i < n; i++) s += x[i];
    return s;
}
// endregion

static float ocho_hilos(const float *x, int n) {
    float s = 0;
    #pragma omp parallel for simd reduction(+ : s) num_threads(8)
    for (int i = 0; i < n; i++) s += x[i];
    return s;
}

int main(void) {
    int n = 1 << 24;
    float *x = aligned_alloc(64, n * sizeof(float));
    llenar(x, n);
    MEDIR("C, en orden", 20, en_orden(x, n));
    MEDIR("C, con permiso para reordenar", 20, con_permiso(x, n));
    MEDIR("C, con permiso y ocho hilos", 40, ocho_hilos(x, n));
}
