#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

enum { MIB = 1024 * 1024 };

static double us(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

// Escribe dos líneas de lo que el núcleo cuenta de este proceso: VmSize y VmRSS.
static void memoria(const char *cuando) {
    char linea[256];
    long direcciones = 0, marcos = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (f && fgets(linea, sizeof linea, f)) {
        sscanf(linea, "VmSize: %ld", &direcciones);
        sscanf(linea, "VmRSS: %ld", &marcos);
    }
    if (f) fclose(f);
    printf("%-26s VmSize %5ld MiB   VmRSS %4ld MiB\n", cuando, direcciones / 1024, marcos / 1024);
}

int main(void) {
    memoria("al empezar");

    double antes = us();
    char *p = mmap(NULL, 1024L * MIB, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    double tarda = us() - antes;
    memoria("con 1 GiB pedido");

    for (long i = 0; i < 100L * MIB; i += 4096) p[i] = 1;
    memoria("tras escribir en 100 MiB");

    printf("mmap ha tardado %.0f µs\n", tarda);
}
