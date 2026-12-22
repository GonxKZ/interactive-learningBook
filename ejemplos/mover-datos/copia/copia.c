#include <immintrin.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

enum { INTENTOS = 100 };
static const size_t BYTES = 128ul << 20;  // ocho veces la última caché

static double ahora(void) {  // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: bucles
static __m256i visto;  // lo que se lee tiene que usarse, o el compilador no lo leería

static void leer(char *destino, const char *origen) {
    (void)destino;
    __m256i junto = _mm256_setzero_si256();
    for (size_t i = 0; i < BYTES; i += 32)
        junto = _mm256_xor_si256(junto, _mm256_load_si256((const __m256i *)&origen[i]));
    visto = _mm256_xor_si256(visto, junto);
}

static void copiar(char *destino, const char *origen) {
    for (size_t i = 0; i < BYTES; i += 32) {
        __m256i trozo = _mm256_load_si256((const __m256i *)&origen[i]);
        _mm256_store_si256((__m256i *)&destino[i], trozo);  // escritura corriente
    }
}

static void copiar_sin_cache(char *destino, const char *origen) {
    for (size_t i = 0; i < BYTES; i += 32) {
        __m256i trozo = _mm256_load_si256((const __m256i *)&origen[i]);
        _mm256_stream_si256((__m256i *)&destino[i], trozo);  // escritura no temporal
    }
    _mm_sfence();  // que hayan salido todas antes de seguir
}
// endregion

static void con_memcpy(char *destino, const char *origen) { memcpy(destino, origen, BYTES); }

static char *pedir(void) {
    char *zona = aligned_alloc(2ul << 20, BYTES);
    if (zona == NULL) exit(1);
    madvise(zona, BYTES, MADV_HUGEPAGE);
    for (size_t i = 0; i < BYTES; i++) zona[i] = (char)i;
    return zona;
}

static void medir(const char *nombre, void (*tarea)(char *, const char *), char *a, const char *b) {
    double mejor = 1e18;
    for (int i = 0; i < INTENTOS; i++) {
        double antes = ahora();
        tarea(a, b);
        double tarda = ahora() - antes;
        if (tarda < mejor) mejor = tarda;
    }
    printf("%-24s %6.1f ms %6.1f GB/s\n", nombre, mejor / 1e6, BYTES / mejor);
}

int main(void) {
    char *origen = pedir(), *destino = pedir();
    medir("leer", leer, destino, origen);
    medir("copiar", copiar, destino, origen);
    medir("copiar sin caché", copiar_sin_cache, destino, origen);
    medir("memcpy", con_memcpy, destino, origen);
    return memcmp(origen, destino, BYTES) != 0;
}
