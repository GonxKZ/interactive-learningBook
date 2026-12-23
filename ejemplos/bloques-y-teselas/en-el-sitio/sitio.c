// Transpone una matriz sobre sí misma, por teselas, y la compara con
// la que sale de dos bucles y otra matriz. Lados de 1 a 100.
#include <stdio.h>

enum { S = 16, MAYOR = 100 };
static float matriz[MAYOR * MAYOR], bien[MAYOR * MAYOR];

static int menor(int x, int y) { return x < y ? x : y; }

// region: transpon
void transpon(int n, float *m) {
    for (int i1 = 0; i1 < n; i1 += S)
        for (int j1 = i1; j1 < n; j1 += S)
            for (int i = i1; i < menor(i1 + S, n); i += 1)
                for (int j = i1 == j1 ? i + 1 : j1;
                     j < menor(j1 + S, n); j += 1) {
                    float uno = m[i * n + j];
                    m[i * n + j] = m[j * n + i];
                    m[j * n + i] = uno;
                }
}
// endregion

int main(void) {
    int buenas = 0;
    for (int n = 1; n <= MAYOR; n += 1) {
        for (int i = 0; i < n * n; i += 1) matriz[i] = (float)i;
        for (int i = 0; i < n; i += 1)
            for (int j = 0; j < n; j += 1)
                bien[j * n + i] = matriz[i * n + j];
        transpon(n, matriz);
        int distintos = 0;
        for (int i = 0; i < n * n; i += 1)
            distintos += matriz[i] != bien[i];
        buenas += distintos == 0;
    }
    printf("%d lados de %d, sin diferencias\n", buenas, MAYOR);
}
