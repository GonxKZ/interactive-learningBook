#include <stdio.h>
#include <sys/mman.h>

enum { MIB = 1024 * 1024 };

// Los marcos que hay detrás de las direcciones de este proceso, en MiB.
static long residente(void) {
    char linea[256];
    long kib = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (f && fgets(linea, sizeof linea, f)) sscanf(linea, "VmRSS: %ld", &kib);
    if (f) fclose(f);
    return kib / 1024;
}

int main(void) {
    volatile char *p = mmap(NULL, 100L * MIB, PROT_READ | PROT_WRITE,
                            MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise((void *)p, 100L * MIB, MADV_NOHUGEPAGE);
    long antes = residente();

    long suma = 0;
    for (long i = 0; i < 100L * MIB; i += 4096) suma += p[i];
    printf("leer 100 MiB:     suma %ld, %3ld MiB más\n", suma, residente() - antes);

    for (long i = 0; i < 100L * MIB; i += 4096) p[i] = 1;
    printf("escribir en ellos:        %3ld MiB más\n", residente() - antes);
}
