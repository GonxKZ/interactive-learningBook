#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

#define MIB (1024UL * 1024)
#define ENORME (2 * MIB)
#define SALTOS 4000000

struct parada {
    struct parada *siguiente;
    char resto[56];
};

static volatile uintptr_t ultima;

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

static uint32_t x;

static uint32_t azar(uint32_t tope) {
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    return x % tope;
}

// region: bucle
static double ns_por_salto(struct parada *p) {
    double antes = ahora();
    for (long i = 0; i < SALTOS; i++) p = p->siguiente;
    double despues = ahora();
    ultima = (uintptr_t)p;
    return (despues - antes) / SALTOS;
}
// endregion

/* Una parada por página, en una línea al azar, y todas enlazadas en un orden al azar.
   La semilla es siempre la misma, así que el orden también. */
static void enlazar(struct parada *region, uint32_t *orden, uint32_t paginas) {
    x = 2026;
    for (uint32_t i = 0; i < paginas; i++) orden[i] = i * 64 + azar(64);
    for (uint32_t i = paginas - 1; i > 0; i--) {
        uint32_t j = azar(i + 1), guardada = orden[i];
        orden[i] = orden[j];
        orden[j] = guardada;
    }
    for (uint32_t i = 0; i < paginas; i++)
        region[orden[i]].siguiente = &region[orden[(i + 1) % paginas]];
}

// region: region
static char *region_alineada(size_t bytes, int consejo) {
    char *p = mmap(NULL, bytes + ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    uintptr_t alineada = (direccion + ENORME - 1) & ~(ENORME - 1);
    p += alineada - direccion;
    madvise(p, bytes, consejo);
    return p;
}
// endregion

int main(void) {
    const uint32_t tamanos[] = {1, 4, 8, 16, 32, 64, 256, 1024};
    const int consejos[] = {MADV_NOHUGEPAGE, MADV_HUGEPAGE};
    printf("  MiB  páginas   de 4 KiB       de 2 MiB\n");
    for (int t = 0; t < 8; t++) {
        uint32_t paginas = tamanos[t] * 256;
        uint32_t *orden = malloc(paginas * sizeof *orden);
        if (orden == NULL) return 1;
        printf("%5u %8u", tamanos[t], paginas);
        for (int c = 0; c < 2; c++) {
            char *p = region_alineada(tamanos[t] * MIB, consejos[c]);
            enlazar((struct parada *)p, orden, paginas);
            ns_por_salto((struct parada *)p + orden[0]);
            double mejor = 1e9, peor = 0;
            for (int i = 0; i < 9; i++) {
                double ns = ns_por_salto((struct parada *)p + orden[0]);
                if (ns < mejor) mejor = ns;
                if (ns > peor) peor = ns;
            }
            printf("  %5.1f (%5.1f)", mejor, peor);
            munmap(p, tamanos[t] * MIB);
        }
        puts(" ns");
        free(orden);
    }
}
