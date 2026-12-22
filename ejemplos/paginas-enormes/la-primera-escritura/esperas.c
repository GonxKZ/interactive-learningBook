#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

#define ENORME (2UL * 1024 * 1024)
#define TROZOS 512

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

static long compactaciones(void) {
    FILE *archivo = fopen("/proc/vmstat", "r");
    if (archivo == NULL) exit(1);
    char linea[256];
    long veces = 0;
    while (fgets(linea, sizeof linea, archivo) != NULL)
        if (sscanf(linea, "compact_stall %ld", &veces) == 1) break;
    fclose(archivo);
    return veces;
}

static void medir(const char *nombre, int consejo, size_t paso) {
    char *p = mmap(NULL, (TROZOS + 1) * ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    p += ((direccion + ENORME - 1) & ~(ENORME - 1)) - direccion;
    madvise(p, TROZOS * ENORME, consejo);

    long lentas = 0, compactado = compactaciones();
    double peor = 0, total = 0;
    // region: bucle
    for (size_t i = 0; i < TROZOS * ENORME; i += paso) {
        double antes = ahora();
        p[i] = 1;
        double espera = ahora() - antes;
        total += espera;
        if (espera > peor) peor = espera;
        if (espera > 1000) lentas++;
    }
    // endregion
    size_t veces = TROZOS * ENORME / paso;
    printf("%s: %6zu fallos, media %6.1f µs, el peor %7.0f µs, %3ld de más de 1 ms, "
           "total %4.0f ms, compactaciones %ld\n",
           nombre, veces, total / veces, peor, lentas, total / 1000, compactaciones() - compactado);
    munmap(p, TROZOS * ENORME);
}

int main(void) {
    for (int i = 0; i < 3; i++) {
        medir("4 KiB", MADV_NOHUGEPAGE, 4096);
        medir("2 MiB", MADV_HUGEPAGE, ENORME);
    }
}
