#define _GNU_SOURCE
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

static long tablas(void) {
    char linea[256];
    long valor = -1;
    FILE *f = fopen("/proc/self/status", "r");
    while (fgets(linea, sizeof linea, f))
        sscanf(linea, "VmPTE: %ld", &valor);
    fclose(f);
    return valor;
}

// #region prueba
/* Escribe en `cuantas` páginas, separadas `salto` bytes, y cuenta los KiB de tablas nuevas. */
static void prueba(const char *nombre, size_t cuantas, size_t salto) {
    size_t total = cuantas * salto;
    char *p = mmap(NULL, total, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
    madvise(p, total, MADV_NOHUGEPAGE);
    long antes = tablas();
    for (size_t i = 0; i < cuantas; i++)
        p[i * salto] = 1;
    printf("%-10s %zu páginas, %ld KiB de tablas\n", nombre, cuantas, tablas() - antes);
    munmap(p, total);
}
// #endregion prueba

int main(void) {
    prueba("juntas", 16384, 4096);
    prueba("separadas", 16384, 2 << 20);
    return 0;
}
