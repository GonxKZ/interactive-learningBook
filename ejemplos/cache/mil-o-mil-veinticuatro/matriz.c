#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

// region: recorridos
static long por_filas(int n, int m[n][n]) {
    long suma = 0;
    for (int fila = 0; fila < n; fila++)
        for (int columna = 0; columna < n; columna++)
            suma += m[fila][columna];
    return suma;
}

static long por_columnas(int n, int m[n][n]) {
    long suma = 0;
    for (int columna = 0; columna < n; columna++)
        for (int fila = 0; fila < n; fila++)
            suma += m[fila][columna];
    return suma;
}
// endregion

/* ./matriz 1000 filas 25 : recorre veinticinco veces una matriz de 1000 × 1000 y se queda con la más corta */
int main(int cuantos, char *palabras[]) {
    if (cuantos != 4) return 1;
    int n = atoi(palabras[1]), veces = atoi(palabras[3]);
    int (*m)[n] = malloc(sizeof(int[n][n]));
    if (m == NULL) return 1;
    for (int i = 0; i < n * n; i++) m[i / n][i % n] = 1;

    double menor = 1e9;
    long suma = 0;
    for (int vez = 0; vez < veces; vez++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        suma = strcmp(palabras[2], "filas") == 0 ? por_filas(n, m) : por_columnas(n, m);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ms = (despues.tv_sec - antes.tv_sec) * 1e3 + (despues.tv_nsec - antes.tv_nsec) / 1e6;
        if (ms < menor) menor = ms;
    }
    printf("%d × %d por %s: suma %ld, %.2f ms\n", n, n, palabras[2], suma, menor);
    free(m);
}
