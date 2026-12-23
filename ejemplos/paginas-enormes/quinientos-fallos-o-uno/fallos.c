#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/resource.h>

#define ENORME (2UL * 1024 * 1024)

// region: region
static char *dos_mib_alineados(int consejo) {
    char *p = mmap(NULL, 2 * ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    uintptr_t alineada = (direccion + ENORME - 1) & ~(ENORME - 1);
    p += alineada - direccion;
    madvise(p, ENORME, consejo);
    return p;
}
// endregion

// region: leer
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
// endregion

static long fallos(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

// region: contar
static void contar(const char *nombre, int consejo) {
    char *p = dos_mib_alineados(consejo);
    long antes = fallos();
    for (size_t i = 0; i < ENORME; i += 4096) p[i] = 1;
    long despues = fallos();
    printf("%s: %ld fallos, AnonHugePages %ld kB\n", nombre, despues - antes,
           smaps("AnonHugePages: %ld"));
}
// endregion

int main(void) {
    smaps("AnonHugePages: %ld");
    contar("MADV_NOHUGEPAGE", MADV_NOHUGEPAGE);
    contar("MADV_HUGEPAGE  ", MADV_HUGEPAGE);
}
