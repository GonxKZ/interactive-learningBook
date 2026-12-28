#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <x86intrin.h>

enum { MEDIDAS = 10001 };

alignas(64) static volatile unsigned char linea[64];    // una línea de caché entera, y es nuestra

// region: reloj
static uint64_t cronometrar(const volatile unsigned char *p) {
    unsigned nucleo;
    _mm_mfence();                       // espera a que acabe todo lo anterior
    uint64_t antes = __rdtscp(&nucleo);
    _mm_lfence();                       // que la lectura no salga antes que el reloj
    (void)*p;                           // lee un byte y tira el valor
    uint64_t despues = __rdtscp(&nucleo);
    _mm_lfence();                       // y que nada de lo que sigue se adelante
    return despues - antes;
}
// endregion

static int comparar(const void *a, const void *b) {
    uint64_t x = *(const uint64_t *)a, y = *(const uint64_t *)b;
    return (x > y) - (x < y);
}

static void resumir(const char *nombre, uint64_t *t) {
    qsort(t, MEDIDAS, sizeof *t, comparar);
    printf("%-20s mediana %4llu, nueve de cada diez entre %llu y %llu\n", nombre,
           (unsigned long long)t[MEDIDAS / 2], (unsigned long long)t[MEDIDAS / 20],
           (unsigned long long)t[MEDIDAS - 1 - MEDIDAS / 20]);
}

int main(void) {
    static uint64_t dentro[MEDIDAS], fuera[MEDIDAS];
    // region: medir
    for (int i = 0; i < MEDIDAS; i++) {
        (void)*linea;                   // la leemos, y se queda en la caché
        dentro[i] = cronometrar(linea);
        _mm_clflush((const void *)linea);   // la echamos de todas las cachés
        fuera[i] = cronometrar(linea);
    }
    // endregion
    resumir("en la caché", dentro);
    resumir("recién expulsada", fuera);
}
