#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

#define ENORME (2UL * 1024 * 1024)

static long smaps(const char *formato) {
    FILE *archivo = fopen("/proc/self/smaps_rollup", "r");
    if (archivo == NULL) exit(1);
    char linea[256];
    long valor = 0;
    while (fgets(linea, sizeof linea, archivo) != NULL)
        if (sscanf(linea, formato, &valor) == 1) break;
    fclose(archivo);
    return valor;
}

static long base;

static void contar(const char *cuando) {
    printf("%-20s residente %4ld kB, AnonHugePages %4ld kB\n", cuando, smaps("Rss: %ld") - base,
           smaps("AnonHugePages: %ld"));
}

int main(void) {
    char *p = mmap(NULL, 2 * ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) return 1;
    uintptr_t direccion = (uintptr_t)p;
    p += ((direccion + ENORME - 1) & ~(ENORME - 1)) - direccion;

    base = smaps("Rss: %ld");
    printf("Una región de 2 MiB, sin contar los %ld kB del propio programa:\n", base);
    base = smaps("Rss: %ld");
    contar("antes de tocarla");
    // region: pasos
    p[0] = 1;
    contar("un byte escrito");
    if (madvise(p, ENORME, MADV_COLLAPSE) != 0) perror("MADV_COLLAPSE");
    contar("tras MADV_COLLAPSE");
    madvise(p + 7 * 4096, 4096, MADV_DONTNEED);
    contar("tras soltar 4 KiB");
    // endregion
}
