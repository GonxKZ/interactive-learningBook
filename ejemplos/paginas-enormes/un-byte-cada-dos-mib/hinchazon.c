#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>

#define ENORME (2UL * 1024 * 1024)
#define TROZOS 64

static long residente(void) {
    FILE *archivo = fopen("/proc/self/smaps_rollup", "r");
    if (archivo == NULL) exit(1);
    char linea[256];
    long kb = 0;
    while (fgets(linea, sizeof linea, archivo) != NULL)
        if (sscanf(linea, "Rss: %ld", &kb) == 1) break;
    fclose(archivo);
    return kb;
}

static void tocar(const char *nombre, int consejo) {
    char *p = mmap(NULL, (TROZOS + 1) * ENORME, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    uintptr_t direccion = (uintptr_t)p;
    p += ((direccion + ENORME - 1) & ~(ENORME - 1)) - direccion;
    madvise(p, TROZOS * ENORME, consejo);

    long antes = residente();
    // region: bucle
    for (int i = 0; i < TROZOS; i++) p[i * ENORME] = 1;
    // endregion
    printf("%s: la memoria residente sube %6ld kB\n", nombre, residente() - antes);
}

int main(void) {
    residente();
    tocar("MADV_NOHUGEPAGE", MADV_NOHUGEPAGE);
    tocar("MADV_HUGEPAGE  ", MADV_HUGEPAGE);
}
