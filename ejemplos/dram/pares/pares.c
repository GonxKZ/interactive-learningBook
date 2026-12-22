#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <x86intrin.h>

enum { PARES = 12800, VUELTAS = 12, PASADAS = 60 };
static size_t a[PARES], b[PARES];
static uint64_t tarda[PARES];

// region: medir
static uint64_t medir(volatile char *x, volatile char *y) {
    unsigned nada;
    uint64_t antes = __rdtscp(&nada);
    for (int i = 0; i < VUELTAS; i++) {
        _mm_clflush((void *)x);  // fuera de las cachés
        _mm_clflush((void *)y);
        _mm_mfence();
        (void)*x;                // las dos a la vez, desde la DRAM
        (void)*y;
        _mm_lfence();
    }
    return (__rdtscp(&nada) - antes) / VUELTAS;
}
// endregion

static size_t linea_al_azar(size_t bytes) {
    return (((size_t)rand() << 11 ^ (size_t)rand()) % bytes) & ~(size_t)63;
}

static int menor(const void *x, const void *y) {
    uint64_t p = *(const uint64_t *)x, q = *(const uint64_t *)y;
    return (p > q) - (p < q);
}

int main(void) {
    size_t bytes = 1ul << 30;
    char *zona = aligned_alloc(2ul << 20, bytes);
    if (zona == NULL) return 1;
    madvise(zona, bytes, MADV_HUGEPAGE);
    for (size_t i = 0; i < bytes; i += 4096) zona[i] = 1;

    for (int i = 0; i < PARES; i++) {
        a[i] = linea_al_azar(bytes);
        b[i] = linea_al_azar(bytes);
        tarda[i] = UINT64_MAX;
    }
    for (int p = 0; p < PASADAS; p++) {
        for (int i = 0; i < PARES; i++) {
            uint64_t t = medir(&zona[a[i]], &zona[b[i]]);
            if (t < tarda[i]) tarda[i] = t;
        }
    }

    static uint64_t orden[PARES];
    for (int i = 0; i < PARES; i++) orden[i] = tarda[i];
    qsort(orden, PARES, sizeof orden[0], menor);
    uint64_t rapido = orden[0], corriente = orden[PARES / 2];

    enum { NS = 4 };  // el contador avanza unas cuatro veces por nanosegundo
    int cuantos[25] = {0}, lentos = 0, juntos = 0, iguales = 0;
    for (int i = 0; i < PARES; i++) {
        uint64_t casilla = (tarda[i] - rapido) / (4 * NS);
        if (casilla < 25) cuantos[casilla]++;
        int coinciden = ((a[i] ^ b[i]) >> 8 & 3) == 0;  // ¿los bits 8 y 9 son iguales en las dos?
        iguales += coinciden;
        if (tarda[i] > corriente + 25 * NS) {
            lentos++;
            juntos += coinciden;
        }
    }
    for (int c = 0; c < 25; c++) printf("%3d ns más: %4d pares\n", c * 4, cuantos[c]);
    printf("lentos: %d de %d\n", lentos, PARES);
    printf("con los bits 8 y 9 iguales: %d de esos lentos y %d de todos\n", juntos, iguales);
}
