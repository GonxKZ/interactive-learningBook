#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { RATOS = 20000, VUELTAS = 10000, TROZO = 100 };

static _Alignas(64) atomic_ulong latido;  // sube mientras el otro está de verdad en marcha
static _Alignas(64) atomic_int seguir;
static volatile uint64_t resto;

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static void fija(int procesador) {
    cpu_set_t c;
    CPU_ZERO(&c);
    CPU_SET(procesador, &c);
    sched_setaffinity(0, sizeof c, &c);
}

// region: trabajos
/* Cuatro cuentas que no dependen unas de otras. El multiplicador del núcleo no descansa. */
static void cuatro_a_la_vez(int vueltas) {
    uint64_t a = 3, b = 5, d = 7, f = 9;
    for (int i = 0; i < vueltas; i++) {
        a *= 0x9E3779B97F4A7C15u;
        b *= 0x9E3779B97F4A7C15u;
        d *= 0x9E3779B97F4A7C15u;
        f *= 0x9E3779B97F4A7C15u;
    }
    resto = a ^ b ^ d ^ f;
}

/* Cada multiplicación espera a la anterior. El multiplicador pasa libre dos ciclos de cada tres. */
static void una_detras_de_otra(int vueltas) {
    uint64_t a = 3;
    for (int i = 0; i < vueltas; i++) a *= 0x9E3779B97F4A7C15u;
    resto = a;
}
// endregion

static void (*trabajo)(int);

static void *acompana(void *procesador) {
    fija(*(int *)procesador);
    while (atomic_load(&seguir)) {
        trabajo(TROZO);
        atomic_fetch_add_explicit(&latido, 1, memory_order_relaxed);
    }
    return nullptr;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

/* Lo que tarda una vuelta. Solo cuentan los ratos en los que el otro ha estado trabajando todo el tiempo. */
static double mide(int otro) {
    static double t[RATOS];
    pthread_t h;
    atomic_store(&seguir, 1);
    if (otro != -1) pthread_create(&h, nullptr, acompana, &otro);
    int validos = 0;
    double limite = ahora() + 4e9;
    while (validos < RATOS && ahora() < limite) {
        unsigned long antes = atomic_load(&latido);
        double inicio = ahora();
        trabajo(VUELTAS);
        double rato = (ahora() - inicio) / VUELTAS;
        if (otro == -1 || atomic_load(&latido) - antes >= VUELTAS / TROZO * 8 / 10) t[validos++] = rato;
    }
    atomic_store(&seguir, 0);
    if (otro != -1) pthread_join(h, nullptr);
    qsort(t, (size_t)validos, sizeof t[0], compara);
    return validos == 0 ? 0 : t[validos / 100];
}

int main(void) {
    fija(2);
    printf("%-22s %8s %14s %14s\n", "ns por vuelta", "él solo", "otro núcleo", "mismo núcleo");
    trabajo = cuatro_a_la_vez;
    printf("%-22s %7.2f %13.2f %13.2f\n", "cuatro a la vez", mide(-1), mide(4), mide(10));
    trabajo = una_detras_de_otra;
    printf("%-22s %7.2f %13.2f %13.2f\n", "una detrás de otra", mide(-1), mide(4), mide(10));
    return 0;
}
