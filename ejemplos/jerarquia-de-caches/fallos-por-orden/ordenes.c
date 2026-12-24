#include <stdio.h>
#include <string.h>

enum { N = 240 };
static double a[N][N], b[N][N], c[N][N];

[[gnu::noinline]] static void ijk(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) {
            double suma = 0;
            for (int k = 0; k < N; k++) suma += a[i][k] * b[k][j];
            c[i][j] += suma;
        }
}

[[gnu::noinline]] static void ikj(void) {
    for (int i = 0; i < N; i++)
        for (int k = 0; k < N; k++)
            for (int j = 0; j < N; j++) c[i][j] += a[i][k] * b[k][j];
}

[[gnu::noinline]] static void jki(void) {
    for (int j = 0; j < N; j++)
        for (int k = 0; k < N; k++)
            for (int i = 0; i < N; i++) c[i][j] += a[i][k] * b[k][j];
}

int main(int cuantos, char *argumentos[]) {
    if (cuantos != 2) return 1;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) a[i][j] = i + j, b[i][j] = i - j;
    if (strcmp(argumentos[1], "ijk") == 0) ijk();
    else if (strcmp(argumentos[1], "ikj") == 0) ikj();
    else jki();
    printf("%.0f\n", c[N / 2][N / 3]);
}
