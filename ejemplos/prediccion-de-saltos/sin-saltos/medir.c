#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 1000000

long suma_grandes(const uint8_t *v, int n); // en sumar.c

// region: cronometro
double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Suma cien veces y se queda con la que menos tarda.
void mide(const char *nombre, const uint8_t *v) {
    double menor = 1e12;
    long suma = 0;
    for (int vez = 0; vez < 100; vez++) {
        double antes = nanosegundos();
        suma = suma_grandes(v, N);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    printf("%-13s %.2f ns por número, suma %ld\n", nombre, menor / N, suma);
}
// endregion

int compara(const void *a, const void *b) {
    return *(const uint8_t *)a - *(const uint8_t *)b;
}

int main(void) {
    static uint8_t v[N];
    srand(1);
    for (int i = 0; i < N; i++)
        v[i] = rand() >> 8;
    mide("desordenados:", v);
    qsort(v, N, 1, compara);
    mide("ordenados:", v);
}
