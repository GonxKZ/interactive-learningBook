#include <string.h>

enum { N = 768, KC = 256 };
typedef double Cuatro __attribute__((vector_size(32)));

void por_filas(double *restrict c, double a, const double *restrict b) {
    for (int j = 0; j < N; j += 1)
        c[j] += a * b[j];
}

void micronucleo(const double *a, const double *b, double *c) {
    Cuatro r[4][2];
    for (int i = 0; i < 4; i += 1) memcpy(r[i], c + i * N, 64);
    for (int k = 0; k < KC; k += 1, a += 4, b += 8) {
        Cuatro b0, b1;
        memcpy(&b0, b, 32);
        memcpy(&b1, b + 4, 32);
        for (int i = 0; i < 4; i += 1) {
            r[i][0] += a[i] * b0;
            r[i][1] += a[i] * b1;
        }
    }
    for (int i = 0; i < 4; i += 1) memcpy(c + i * N, r[i], 64);
}
