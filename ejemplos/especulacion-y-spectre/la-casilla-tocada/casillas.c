#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <x86intrin.h>

enum { CASILLAS = 16, SEPARACION = 4096, REPETICIONES = 1001 };

alignas(4096) static volatile unsigned char tablero[CASILLAS * SEPARACION];

// region: apuntar
[[gnu::noinline]] static void apuntar(unsigned numero) {
    (void)tablero[numero * SEPARACION];     // no devuelve nada ni escribe nada
}
// endregion

static void echar(unsigned casilla) {
    _mm_clflush((const void *)&tablero[casilla * SEPARACION]);
}

static uint64_t cronometrar(unsigned casilla) {
    unsigned nucleo;
    _mm_mfence();
    uint64_t antes = __rdtscp(&nucleo);
    _mm_lfence();
    (void)tablero[casilla * SEPARACION];
    uint64_t despues = __rdtscp(&nucleo);
    _mm_lfence();
    return despues - antes;
}

static int comparar(const void *a, const void *b) {
    uint64_t x = *(const uint64_t *)a, y = *(const uint64_t *)b;
    return (x > y) - (x < y);
}

static uint64_t mediana(uint64_t *t) {
    qsort(t, REPETICIONES, sizeof *t, comparar);
    return t[REPETICIONES / 2];
}

// Lo que separa una lectura rápida de una lenta en esta máquina: el punto medio de las dos.
static uint64_t calibrar(void) {
    static uint64_t dentro[REPETICIONES], fuera[REPETICIONES];
    for (int r = 0; r < REPETICIONES; r++) {
        apuntar(0);
        dentro[r] = cronometrar(0);
        echar(0);
        fuera[r] = cronometrar(0);
    }
    return (mediana(dentro) + mediana(fuera)) / 2;
}

int main(void) {
    memset((void *)tablero, 1, sizeof tablero);     // para que cada página exista de verdad
    uint64_t umbral = calibrar();
    static uint64_t t[CASILLAS][REPETICIONES];

    // region: averiguar
    for (int r = 0; r < REPETICIONES; r++)
        for (unsigned n = 0; n < CASILLAS; n++) {
            for (unsigned c = 0; c < CASILLAS; c++) echar(c);
            _mm_mfence();
            apuntar(11);
            unsigned mirada = (n * 7 + 3) % CASILLAS;   // en cada ronda se mira una, salteadas
            t[mirada][r] = cronometrar(mirada);
        }
    // endregion

    printf("umbral: %llu ciclos\n", (unsigned long long)umbral);
    puts("casilla   mediana   veces por debajo del umbral");
    for (unsigned c = 0; c < CASILLAS; c++) {
        int rapidas = 0;
        for (int r = 0; r < REPETICIONES; r++) rapidas += t[c][r] < umbral;
        printf("%7u %9llu %11d de %d\n", c, (unsigned long long)mediana(t[c]), rapidas, REPETICIONES);
    }
}
