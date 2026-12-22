#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>
#include <x86intrin.h>

enum { LECTURAS = 800000, TRAMO = 2000 };
static double cuando[LECTURAS], tarda[LECTURAS];

static double ahora(void) {  // en microsegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

// region: leer
static void leer(char *zona, size_t bytes) {
    size_t donde = 0;
    unsigned nada;
    uint64_t antes = __rdtscp(&nada);
    uint64_t inicio = antes;
    for (int i = 0; i < LECTURAS; i++) {
        donde = (donde + 2654435761u * 64ul) % bytes;  // otra línea, lejos de la anterior
        (void)*(volatile char *)&zona[donde];          // léela de verdad
        _mm_lfence();                                  // y espera a que llegue
        uint64_t despues = __rdtscp(&nada);
        cuando[i] = antes - inicio;
        tarda[i] = despues - antes;
        antes = despues;
    }
}
// endregion

// region: fuerza
// ¿Se amontonan las lecturas lentas en la misma parte de un reloj que da una vuelta cada `periodo`?
static double fuerza(const double *lentas, int cuantas, double periodo) {
    double total = 0;
    int tramos = 0;
    for (int i = 0; i < cuantas; tramos++) {
        double x = 0, y = 0, fin = lentas[i] + TRAMO;
        int suyas = 0;
        for (; i < cuantas && lentas[i] < fin; i++, suyas++) {
            double angulo = 2 * M_PI * lentas[i] / periodo;  // la aguja, en radianes
            x += cos(angulo);
            y += sin(angulo);
        }
        total += (x * x + y * y) / suyas;  // al azar, esto vale 1 de media
    }
    return total / tramos;
}
// endregion

static int menor(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    size_t bytes = 256ul << 20;
    char *zona = aligned_alloc(2ul << 20, bytes);
    if (zona == NULL) return 1;
    madvise(zona, bytes, MADV_HUGEPAGE);
    for (size_t i = 0; i < bytes; i += 64) zona[i] = 1;
    for (size_t i = 0; i < bytes; i += 64) _mm_clflush(&zona[i]);
    _mm_mfence();

    double t0 = ahora();
    unsigned nada;
    uint64_t c0 = __rdtscp(&nada);
    leer(zona, bytes);
    double cuentas_por_us = (__rdtscp(&nada) - c0) / (ahora() - t0);
    for (int i = 0; i < LECTURAS; i++) {
        cuando[i] /= cuentas_por_us;
        tarda[i] = tarda[i] / cuentas_por_us * 1000;
    }

    static double orden[LECTURAS];
    for (int i = 0; i < LECTURAS; i++) orden[i] = tarda[i];
    qsort(orden, LECTURAS, sizeof orden[0], menor);
    double normal = orden[LECTURAS / 2];
    printf("lectura normal: %.0f ns\n", normal);

    // region: buscar
    static double lentas[LECTURAS];
    int cuantas = 0;
    for (int i = 0; i < LECTURAS; i++)
        if (tarda[i] > normal * 1.6) lentas[cuantas++] = cuando[i];

    double mejor = 0, cual = 0;
    for (int ns = 1000; ns <= 10000; ns += 1 + ns / 1000 * (ns / 1000) / 8) {
        double f = fuerza(lentas, cuantas, ns / 1000.0);
        if (f > mejor) {
            mejor = f;
            cual = ns / 1000.0;
        }
    }
    // endregion
    printf("lecturas lentas: %d de %d\n", cuantas, LECTURAS);
    printf("periodo que más destaca entre 1 y 10 µs: %.3f µs\n", cual);
    printf("destaca %.0f veces sobre el azar\n", mejor);
}
