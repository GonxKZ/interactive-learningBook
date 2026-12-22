#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <x86intrin.h>

enum { MEDIDAS = 1001, LINEA = 64, ESLABONES = 16, SEPARACION = 4096 + LINEA };

// Dieciséis líneas en cadena: cada una guarda la dirección de la siguiente.
alignas(4096) static unsigned char cadena[ESLABONES * SEPARACION];

static void *volatile *eslabon(int i) { return (void *volatile *)&cadena[i * SEPARACION]; }

// region: reloj
static uint64_t cronometrar(int cuantas) {
    unsigned nucleo;
    void *volatile *p = eslabon(0);
    _mm_mfence();
    uint64_t antes = __rdtscp(&nucleo);
    _mm_lfence();
    for (int i = 0; i < cuantas; i++) p = *p;       // cada lectura necesita la anterior
    asm volatile("" : : "r"(p));
    uint64_t despues = __rdtscp(&nucleo);
    _mm_lfence();
    return despues - antes;
}
// endregion

// Leer muchas otras líneas empuja las nuestras fuera de las cachés en las que no cabe todo.
static void recorrer(const volatile unsigned char *relleno, size_t bytes) {
    for (int pasada = 0; pasada < 3; pasada++)
        for (size_t i = 0; i < bytes; i += LINEA) (void)relleno[i];
}

static int comparar(const void *a, const void *b) {
    uint64_t x = *(const uint64_t *)a, y = *(const uint64_t *)b;
    return (x > y) - (x < y);
}

static uint64_t medir(int cuantas, const volatile unsigned char *relleno, size_t bytes, bool echar) {
    static uint64_t t[MEDIDAS];
    for (int m = 0; m < MEDIDAS; m++) {
        for (int i = 0; i < ESLABONES; i++) (void)*eslabon(i);
        recorrer(relleno, bytes);
        for (int i = 0; echar && i < ESLABONES; i++) _mm_clflush((const void *)eslabon(i));
        t[m] = cronometrar(cuantas);
    }
    qsort(t, MEDIDAS, sizeof *t, comparar);
    return t[MEDIDAS / 2];
}

int main(void) {
    size_t mayor = 2u << 20;
    unsigned char *relleno = aligned_alloc(2u << 20, mayor);
    if (relleno == nullptr) return 1;
    memset(relleno, 1, mayor);
    for (int i = 0; i < ESLABONES; i++) *eslabon(i) = (void *)eslabon((i + 1) % ESLABONES);

    const struct { const char *nombre; size_t bytes; bool echar; } casos[] = {
        {"recién leída", 0, false},
        {"tras leer otros 256 KiB", 256u << 10, false},
        {"tras leer otros 2 MiB", mayor, false},
        {"tras clflush", 0, true},
    };
    puts("                           una lectura   dieciséis en cadena");
    for (int c = 0; c < 4; c++)
        printf("%-26s %9llu %17llu\n", casos[c].nombre,
               (unsigned long long)medir(1, relleno, casos[c].bytes, casos[c].echar),
               (unsigned long long)medir(ESLABONES, relleno, casos[c].bytes, casos[c].echar));
    free(relleno);
}
