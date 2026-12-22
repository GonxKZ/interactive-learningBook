#include <stdint.h>
#include <stdio.h>
#include <time.h>

#define N 2048

// region: productos
uint64_t en_fila(const uint64_t *v) {
    uint64_t p = 1;
    for (int i = 0; i < N; i++)
        p = p * v[i];
    return p;
}

uint64_t en_cuatro_filas(const uint64_t *v) {
    uint64_t a = 1, b = 1, c = 1, d = 1;
    for (int i = 0; i < N; i += 4) {
        a = a * v[i];
        b = b * v[i + 1];
        c = c * v[i + 2];
        d = d * v[i + 3];
    }
    return a * b * c * d;
}
// endregion

// region: cronometro
double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

double menor(double a, double b) {
    return a < b ? a : b;
}
// endregion

int main(void) {
    static uint64_t v[N];
    for (int i = 0; i < N; i++)
        v[i] = 2 * i + 3;

    uint64_t uno = 0, cuatro = 0;
    double t_uno = 1e9, t_cuatro = 1e9;
    for (int vez = 0; vez < 20000; vez++) {
        double t0 = nanosegundos();
        uno = en_fila(v);
        double t1 = nanosegundos();
        cuatro = en_cuatro_filas(v);
        double t2 = nanosegundos();
        t_uno = menor(t_uno, t1 - t0);
        t_cuatro = menor(t_cuatro, t2 - t1);
    }
    printf("en una fila:     %.2f ns por número, producto %lu\n", t_uno / N, uno);
    printf("en cuatro filas: %.2f ns por número, producto %lu\n", t_cuatro / N, cuatro);
}
