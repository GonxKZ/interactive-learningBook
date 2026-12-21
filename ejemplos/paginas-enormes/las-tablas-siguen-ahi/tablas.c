#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

#define ENORME (2UL * 1024 * 1024)
#define GIB (512 * ENORME)

static long tablas(void) {
    FILE *archivo = fopen("/proc/self/status", "r");
    if (archivo == NULL) exit(1);
    char linea[256];
    long kb = 0;
    while (fgets(linea, sizeof linea, archivo) != NULL)
        if (sscanf(linea, "VmPTE: %ld", &kb) == 1) break;
    fclose(archivo);
    return kb;
}

// region: gib
static void escribir_un_gib(const char *nombre, int consejo) {
    char *p = mmap(NULL, GIB + ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    p += ((direccion + ENORME - 1) & ~(ENORME - 1)) - direccion;
    madvise(p, GIB, consejo);
    long antes = tablas();
    for (size_t i = 0; i < GIB; i += 4096) p[i] = 1;
    printf("%s: las tablas crecen %ld kB\n", nombre, tablas() - antes);
    munmap(p, GIB);
}
// endregion

int main(void) {
    escribir_un_gib("MADV_NOHUGEPAGE", MADV_NOHUGEPAGE);
    escribir_un_gib("MADV_HUGEPAGE  ", MADV_HUGEPAGE);
}
