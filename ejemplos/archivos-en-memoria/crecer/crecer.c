#define _GNU_SOURCE
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>

enum { MIB = 1 << 20 };

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static char *pedir(size_t bytes) {
    return mmap(NULL, bytes, PROT_READ | PROT_WRITE,
                MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
}

int main(void) {
    size_t viejo = 256 * MIB, nuevo = 512 * MIB;

    // region: copiar
    char *a = pedir(viejo);
    memset(a, 'a', viejo);
    double t0 = milisegundos();
    char *b = pedir(nuevo);
    memcpy(b, a, viejo);
    munmap(a, viejo);
    double t1 = milisegundos();
    printf("pedir y copiar: %6.2f ms, último byte '%c'\n", t1 - t0, b[viejo - 1]);
    // endregion

    // region: mudar
    char *c = pedir(viejo);
    memset(c, 'c', viejo);
    t0 = milisegundos();
    char *d = mremap(c, viejo, nuevo, MREMAP_MAYMOVE);
    t1 = milisegundos();
    printf("mremap:         %6.2f ms, último byte '%c', %s\n", t1 - t0,
           d[viejo - 1], c == d ? "en el mismo sitio" : "en otras direcciones");
    // endregion
}
