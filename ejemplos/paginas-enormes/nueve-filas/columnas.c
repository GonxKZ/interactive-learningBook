#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

#define ENORME (2UL * 1024 * 1024)
#define COLUMNAS 256

static volatile double suma;

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

static double *matriz(int filas, int por_fila, int consejo) {
    size_t bytes = (size_t)filas * por_fila * sizeof(double);
    char *p = mmap(NULL, bytes + 2 * ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    p += ((direccion + ENORME - 1) & ~(ENORME - 1)) - direccion;
    madvise(p, bytes + ENORME, consejo);
    double *m = (double *)p;
    for (size_t i = 0; i < (size_t)filas * por_fila; i++) m[i] = 1;
    return m;
}

// region: columnas
/* Suma las primeras columnas de una matriz, una columna detrás de otra. */
static double ns_por_elemento(const double *m, int filas, int por_fila) {
    double s = 0, antes = ahora();
    for (int columna = 0; columna < COLUMNAS; columna++)
        for (int fila = 0; fila < filas; fila++)
            s += m[(size_t)fila * por_fila + columna];
    double despues = ahora();
    suma = s;
    return (despues - antes) / (COLUMNAS * filas);
}
// endregion

int main(void) {
    const int filas[] = {4, 8, 9, 12, 16, 32, 64};
    const int por_fila[] = {16384, 16392};
    const int consejos[] = {MADV_NOHUGEPAGE, MADV_HUGEPAGE};
    for (int a = 0; a < 2; a++) {
        printf("%d números por fila (%zu bytes)\n", por_fila[a], por_fila[a] * sizeof(double));
        puts(" filas   4 KiB   2 MiB");
        for (int f = 0; f < 7; f++) {
            printf("%6d", filas[f]);
            for (int c = 0; c < 2; c++) {
                double *m = matriz(filas[f], por_fila[a], consejos[c]);
                double mejor = 1e9;
                for (int i = 0; i < 50; i++) {
                    double ns = ns_por_elemento(m, filas[f], por_fila[a]);
                    if (ns < mejor) mejor = ns;
                }
                printf("  %6.2f", mejor);
            }
            puts(" ns");
        }
    }
}
