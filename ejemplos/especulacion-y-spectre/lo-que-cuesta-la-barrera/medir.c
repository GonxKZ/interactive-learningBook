#include "leer.h"
#include <stdint.h>
#include <stdio.h>
#include <time.h>

enum { TAM = 512, LECTURAS = 1024, TANDAS = 5000 };

static long tabla[TAM];
static size_t indices[LECTURAS];

static double segundos_a_ns(struct timespec a, struct timespec b) {
    return (b.tv_sec - a.tv_sec) * 1e9 + (b.tv_nsec - a.tv_nsec);
}

// Lo que dura un ciclo: mil sumas en cadena, a una por ciclo.
static double un_ciclo(void) {
    double mejor = 1e9;
    for (int t = 0; t < TANDAS; t++) {
        struct timespec antes, despues;
        long x = 0;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int i = 0; i < 1000; i++)
            asm volatile("add $1, %0\n\tadd $1, %0\n\tadd $1, %0\n\tadd $1, %0" : "+r"(x) : : "cc");
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = segundos_a_ns(antes, despues) / 4000;
        if (ns < mejor) mejor = ns;
    }
    return mejor;
}

static double por_lectura(sumador *f) {
    [[maybe_unused]] static volatile long resultado;
    double mejor = 1e9;
    for (int t = 0; t < TANDAS; t++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        resultado = f(tabla, TAM, indices, LECTURAS);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = segundos_a_ns(antes, despues) / LECTURAS;
        if (ns < mejor) mejor = ns;
    }
    return mejor;
}

int main(void) {
    uint32_t azar = 2026;
    for (int i = 0; i < TAM; i++) tabla[i] = i;
    for (int i = 0; i < LECTURAS; i++) {        // todos los índices están dentro
        azar = azar * 1664525u + 1013904223u;
        indices[i] = (azar >> 16) % TAM;
    }
    un_ciclo();                                 // para que el reloj del núcleo suba del todo
    double ciclo = un_ciclo();
    printf("solo el if:          %4.1f ciclos por lectura\n", por_lectura(sumar_comprobando) / ciclo);
    printf("if y máscara:        %4.1f ciclos por lectura\n", por_lectura(sumar_con_mascara) / ciclo);
    printf("if y lfence:         %4.1f ciclos por lectura\n", por_lectura(sumar_con_barrera) / ciclo);
}
