#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>

#define MIB (1024UL * 1024)

static long enormes(void) {
    FILE *archivo = fopen("/proc/self/smaps_rollup", "r");
    if (archivo == NULL) exit(1);
    char linea[256];
    long kb = 0;
    while (fgets(linea, sizeof linea, archivo) != NULL)
        if (sscanf(linea, "AnonHugePages: %ld", &kb) == 1) break;
    fclose(archivo);
    return kb / 2048;
}

// region: probar
static void probar(const char *nombre, char *p, size_t bytes) {
    if (p == NULL) exit(1);
    long antes = enormes();
    size_t sobra = (uintptr_t)p % 4096;
    if (madvise(p - sobra, bytes + sobra, MADV_HUGEPAGE) != 0) perror("madvise");
    memset(p, 1, bytes);
    printf("%s de 4 MiB, a %4zu KiB de un múltiplo de 2 MiB: %ld enormes\n", nombre,
           (uintptr_t)p % (2 * MIB) / 1024, enormes() - antes);
}
// endregion

int main(void) {
    for (int i = 0; i < 4; i++) probar("malloc       ", malloc(4 * MIB), 4 * MIB);
    for (int i = 0; i < 4; i++)
        probar("aligned_alloc", aligned_alloc(2 * MIB, 4 * MIB), 4 * MIB);
}
