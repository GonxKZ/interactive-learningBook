#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define N 300
#define LEJOS 1000000 // no hay camino, y cabe sumarlo dos veces

static int carretera[N][N], buena[N][N], d[N][N];

// region: orden-bueno
// Al empezar, d[i][j] es la carretera directa de i a j.
void por_k(void) {
    for (int k = 0; k < N; k++)
        for (int i = 0; i < N; i++)
            for (int j = 0; j < N; j++)
                if (d[i][k] + d[k][j] < d[i][j])
                    d[i][j] = d[i][k] + d[k][j];
}
// endregion

// region: k-dentro
void por_i(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            for (int k = 0; k < N; k++)
                if (d[i][k] + d[k][j] < d[i][j])
                    d[i][j] = d[i][k] + d[k][j];
}
// endregion

// Bellman-Ford desde cada pueblo, para tener con qué comparar.
void con_bellman_ford(void) {
    memcpy(buena, carretera, sizeof buena);
    for (int s = 0; s < N; s++)
        for (int cambia = 1; cambia;) {
            cambia = 0;
            for (int u = 0; u < N; u++)
                for (int v = 0; v < N; v++)
                    if (buena[s][u] + carretera[u][v] < buena[s][v]) {
                        buena[s][v] = buena[s][u] + carretera[u][v];
                        cambia = 1;
                    }
        }
}

int mal(void) {
    int cuantas = 0;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            cuantas += d[i][j] != buena[i][j];
    return cuantas;
}

int main(void) {
    uint32_t azar = 1;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            carretera[i][j] = i == j ? 0 : LEJOS;
    for (int n = 0; n < N * 4; n++) { // unas ocho carreteras por pueblo
        int a = (azar = azar * 1103515245 + 12345) >> 16 & 32767;
        int b = (azar = azar * 1103515245 + 12345) >> 16 & 32767;
        int largo = 1 + ((azar = azar * 1103515245 + 12345) >> 16) % 100;
        if (a % N != b % N)
            carretera[a % N][b % N] = carretera[b % N][a % N] = largo;
    }
    con_bellman_ford();
    printf("%d pueblos, %d parejas\n", N, N * N);
    memcpy(d, carretera, sizeof d);
    por_k();
    printf("con k fuera:              %6d mal\n", mal());
    memcpy(d, carretera, sizeof d);
    for (int vez = 1; vez <= 3; vez++) {
        por_i();
        printf("con k dentro, %d %s %6d mal\n", vez,
               vez == 1 ? "vez:     " : "veces:   ", mal());
    }
}
