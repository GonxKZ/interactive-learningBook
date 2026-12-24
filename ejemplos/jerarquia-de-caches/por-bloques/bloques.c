#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef N
#define N 240
#endif
static double a[N][N], b[N][N], c[N][N];

// region: dos
static void de_una_vez(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            for (int k = 0; k < N; k++) c[i][j] += a[i][k] * b[k][j];
}

/* Lo mismo, a trozos de lado por lado. Los tres bucles de dentro son los de arriba con otros límites. */
static void por_bloques(int lado) {
    for (int ii = 0; ii < N; ii += lado)
        for (int jj = 0; jj < N; jj += lado)
            for (int kk = 0; kk < N; kk += lado)
                for (int i = ii; i < ii + lado; i++)
                    for (int j = jj; j < jj + lado; j++)
                        for (int k = kk; k < kk + lado; k++) c[i][j] += a[i][k] * b[k][j];
}
// endregion

int main(int cuantos, char *argumentos[]) {
    if (cuantos < 2) return 1;
    int lado = atoi(argumentos[1]);
    if (lado != 0 && N % lado != 0) return 1;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) a[i][j] = i + j, b[i][j] = i - j;
    if (lado > 0) por_bloques(lado);
    else de_una_vez();
    printf("%.0f\n", c[N / 2][N / 3]);
}
