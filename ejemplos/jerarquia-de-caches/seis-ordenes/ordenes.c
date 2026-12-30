#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

enum { N = 700 };
static double a[N][N], b[N][N], c[N][N];

// region: tres
/* Los tres bucles van dentro de la misma suma; lo que cambia es cuál queda más adentro. */
static void ijk(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) {
            double suma = 0;
            for (int k = 0; k < N; k++) suma += a[i][k] * b[k][j];
            c[i][j] += suma;
        }
}

static void ikj(void) {
    for (int i = 0; i < N; i++)
        for (int k = 0; k < N; k++)
            for (int j = 0; j < N; j++) c[i][j] += a[i][k] * b[k][j];
}

static void jki(void) {
    for (int j = 0; j < N; j++)
        for (int k = 0; k < N; k++)
            for (int i = 0; i < N; i++) c[i][j] += a[i][k] * b[k][j];
}
// endregion

static void medir(const char *orden, void (*multiplicar)(void)) {
    double menor = 1e9;
    for (int vez = 0; vez < 3; vez++) {
        memset(c, 0, sizeof c);
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        multiplicar();
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double s = (despues.tv_sec - antes.tv_sec) + (despues.tv_nsec - antes.tv_nsec) / 1e9;
        if (s < menor) menor = s;
    }
    printf("%s  %5.2f s   %5.2f ns por multiplicación\n", orden, menor, menor * 1e9 / N / N / N);
}

int main(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) a[i][j] = i + j, b[i][j] = i - j;
    medir("ijk", ijk);
    medir("ikj", ikj);
    medir("jki", jki);
}
