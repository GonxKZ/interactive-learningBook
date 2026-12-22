#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

enum { N = 10000000 };

static int por_valor(const void *a, const void *b) {
    const int *p = a, *q = b;
    return (*p > *q) - (*p < *q);
}

// region: en-linea
// Ordenación rápida: los menores que el pivote a un lado, los mayores al otro, y cada lado igual.
static void en_linea(int *v, long n) {
    while (n > 1) {
        int pivote = v[n / 2];
        long i = 0, j = n - 1;
        while (i <= j) {
            while (v[i] < pivote) i++;
            while (v[j] > pivote) j--;
            if (i <= j) {
                int guardado = v[i];
                v[i++] = v[j];
                v[j--] = guardado;
            }
        }
        en_linea(v, j + 1);
        v += i;
        n -= i;
    }
}
// endregion

// La misma, con la comparación recibida.
[[gnu::noipa]] static void con_puntero(int *v, long n, int (*compara)(const void *, const void *)) {
    while (n > 1) {
        int pivote = v[n / 2];
        long i = 0, j = n - 1;
        while (i <= j) {
            while (compara(&v[i], &pivote) < 0) i++;
            while (compara(&v[j], &pivote) > 0) j--;
            if (i <= j) {
                int guardado = v[i];
                v[i++] = v[j];
                v[j--] = guardado;
            }
        }
        con_puntero(v, j + 1, compara);
        v += i;
        n -= i;
    }
}

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + (double)t.tv_nsec * 1e-9;
}

int main(void) {
    int *original = malloc(N * sizeof *original), *v = malloc(N * sizeof *v);
    if (original == nullptr || v == nullptr) return 1;
    for (int i = 0; i < N; i++) original[i] = rand();
    double mejor[3] = {1e9, 1e9, 1e9};
    for (int repeticion = 0; repeticion < 3; repeticion++)
        for (int k = 0; k < 3; k++) {
            memcpy(v, original, N * sizeof *v);
            double inicio = ahora();
            if (k == 0) qsort(v, N, sizeof *v, por_valor);
            if (k == 1) con_puntero(v, N, por_valor);
            if (k == 2) en_linea(v, N);
            double tarda = ahora() - inicio;
            if (tarda < mejor[k]) mejor[k] = tarda;
            for (int i = 1; i < N; i++)
                if (v[i - 1] > v[i]) return 2;
        }
    printf("qsort de la biblioteca    %.2f s\n", mejor[0]);
    printf("la nuestra, con puntero   %.2f s\n", mejor[1]);
    printf("la nuestra, en línea      %.2f s\n", mejor[2]);
}
