#include <stdio.h>
#include <time.h>

enum { N = 64 * 1024 * 1024 };
static int v[N];

static double segundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++) v[i] = i % 3;

    int suma = 0;
    double antes = segundos();
    for (int i = 0; i < N; i++) suma += v[i];
    double tarda = segundos() - antes;

    printf("%d enteros, suma %d\n", N, suma);
    printf("%.3f segundos, %.2f ns por entero\n", tarda, tarda * 1e9 / N);
}
