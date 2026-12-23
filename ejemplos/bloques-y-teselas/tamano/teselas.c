// Multiplica dos matrices por teselas. Se le dice cuántas filas y
// columnas tienen y el lado de la tesela.
#include <stdio.h>
#include <stdlib.h>

static double a[256 * 256] __attribute__((aligned(4096)));
static double b[256 * 256] __attribute__((aligned(4096)));
static double c[256 * 256] __attribute__((aligned(4096)));

static int menor(int x, int y) { return x < y ? x : y; }

// region: teselas
__attribute__((noinline)) void multiplica(int n, int s) {
    for (int i1 = 0; i1 < n; i1 += s)
        for (int j1 = 0; j1 < n; j1 += s)
            for (int k1 = 0; k1 < n; k1 += s)
                for (int i = i1; i < menor(i1 + s, n); i += 1)
                    for (int j = j1; j < menor(j1 + s, n); j += 1)
                        for (int k = k1; k < menor(k1 + s, n); k += 1)
                            c[i * n + j] += a[i * n + k] * b[k * n + j];
}
// endregion

int main(int cuantos, char **palabras) {
    if (cuantos < 3) return 1;
    int n = atoi(palabras[1]), s = atoi(palabras[2]);
    if (n < 1 || n > 256 || s < 1) return 1;
    for (int i = 0; i < n * n; i += 1) {
        a[i] = i % 7;
        b[i] = i % 5;
    }
    multiplica(n, s);
    printf("%.0f\n", c[n * n - 1]);
}
