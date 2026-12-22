#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { N = 4096, VUELTAS = 50000 };

// region: con-puntero
int maximo_con(const int *v, size_t n, int (*compara)(int, int)) {
    int mejor = v[0];
    for (size_t i = 1; i < n; i++)
        if (compara(v[i], mejor) > 0) mejor = v[i];
    return mejor;
}
// endregion

// region: en-linea
int maximo(const int *v, size_t n) {
    int mejor = v[0];
    for (size_t i = 1; i < n; i++)
        if (v[i] > mejor) mejor = v[i];
    return mejor;
}
// endregion

int por_valor(int a, int b) { return (a > b) - (a < b); }

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

int main(void) {
    static int v[N];
    for (int i = 0; i < N; i++) v[i] = rand();
    // Punteros volatile: el compilador no puede saber a quién llaman ni borrar llamadas repetidas.
    int (*volatile generica)(const int *, size_t, int (*)(int, int)) = maximo_con;
    int (*volatile directa)(const int *, size_t) = maximo;
    double mejor_generica = 1e18, mejor_directa = 1e18;
    for (int repeticion = 0; repeticion < 7; repeticion++) {
        double inicio = ahora();
        for (int k = 0; k < VUELTAS; k++) generica(v, N, por_valor);
        double medio = ahora();
        for (int k = 0; k < VUELTAS; k++) directa(v, N);
        double fin = ahora();
        if (medio - inicio < mejor_generica) mejor_generica = medio - inicio;
        if (fin - medio < mejor_directa) mejor_directa = fin - medio;
    }
    double elementos = (double)N * VUELTAS;
    printf("recibe la comparación  %.3f ns por elemento\n", mejor_generica / elementos);
    printf("la lleva escrita       %.3f ns por elemento\n", mejor_directa / elementos);
}
