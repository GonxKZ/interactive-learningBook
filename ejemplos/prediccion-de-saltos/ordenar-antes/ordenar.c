#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { N = 1 << 20, VECES = 15 };

static uint8_t desordenados[N], ordenados[N];

// region: sumas
__attribute__((noipa)) uint64_t con_salto(const uint8_t *v, size_t n) {
    uint64_t suma = 0;
    for (size_t i = 0; i < n; i++)
        if (v[i] >= 128) suma += v[i];
    return suma;
}

__attribute__((noipa)) uint64_t sin_salto(const uint8_t *v, size_t n) {
    uint64_t suma = 0;
    for (size_t i = 0; i < n; i++) suma += v[i] & -(uint64_t)(v[i] >= 128);
    return suma;
}
// endregion

// Solo cuenta mientras este hilo está en un núcleo: no corre si el sistema se lo da a otro programa.
static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

// Nanosegundos que dura un ciclo ahora mismo: en una cadena de sumas, cada una tarda uno.
static double un_ciclo(void) {
    enum { VUELTAS = 20000, SUMAS = 8 };
    uint64_t x = 0;
    double antes = ahora();
    for (long i = 0; i < VUELTAS; i++) __asm__ volatile(".rept 8\n\tadd $1, %0\n\t.endr" : "+r"(x));
    return (ahora() - antes) / (VUELTAS * SUMAS);
}

static uint64_t medir(const char *caso, uint64_t (*sumar)(const uint8_t *, size_t), const uint8_t *v) {
    uint64_t suma = sumar(v, N);  // la primera pasada calienta la caché y no se cuenta
    printf("%s", caso);
    for (int vez = 0; vez < VECES; vez++) {
        double ciclo = un_ciclo();
        double antes = ahora();
        suma += sumar(v, N);
        double pasado = ahora() - antes;
        printf(" %.2f", pasado / N / ((ciclo + un_ciclo()) / 2));
    }
    putchar('\n');
    return suma;
}

int main(void) {
    uint32_t x = 2463534242u;
    size_t cuantos[256] = {0}, lleno = 0;
    for (size_t i = 0; i < N; i++) {
        x ^= x << 13, x ^= x >> 17, x ^= x << 5;
        desordenados[i] = (uint8_t)(x >> 11);
        cuantos[desordenados[i]]++;
    }
    for (int valor = 0; valor < 256; valor++)
        for (size_t i = 0; i < cuantos[valor]; i++) ordenados[lleno++] = (uint8_t)valor;

    uint64_t a = medir("desordenados-con-salto", con_salto, desordenados);
    uint64_t b = medir("ordenados-con-salto", con_salto, ordenados);
    uint64_t c = medir("desordenados-sin-salto", sin_salto, desordenados);
    uint64_t d = medir("ordenados-sin-salto", sin_salto, ordenados);
    return a == b && b == c && c == d ? EXIT_SUCCESS : EXIT_FAILURE;
}
