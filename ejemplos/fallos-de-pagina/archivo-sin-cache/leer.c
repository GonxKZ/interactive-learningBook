#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>
#include <unistd.h>

enum { BYTES = 10 * 1024 * 1024 };

static double ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

// Proyecta el archivo, lee un byte de cada página y cuenta los fallos.
static void leer(const char *como, int archivo, int consejo) {
    volatile char *p = mmap(NULL, BYTES, PROT_READ, MAP_PRIVATE, archivo, 0);
    madvise((void *)p, BYTES, consejo);
    struct rusage a, b;
    getrusage(RUSAGE_SELF, &a);
    double antes = ms();
    for (int i = 0; i < BYTES; i += 4096) (void)p[i];
    double tarda = ms() - antes;
    getrusage(RUSAGE_SELF, &b);
    printf("%-34s %4ld menores %4ld mayores  %7.2f ms\n", como,
           b.ru_minflt - a.ru_minflt, b.ru_majflt - a.ru_majflt, tarda);
    munmap((void *)p, BYTES);
}

int main(int argc, char **argv) {
    int archivo = argc > 1 ? open(argv[1], O_RDONLY) : -1;
    if (archivo < 0 || lseek(archivo, 0, SEEK_END) < BYTES) return 2;

    leer("(para que todo esté en marcha)", archivo, MADV_NORMAL);
    posix_fadvise(archivo, 0, 0, POSIX_FADV_DONTNEED);   // que el núcleo olvide sus páginas
    leer("del disco, sin adelantarse", archivo, MADV_RANDOM);
    leer("ya en memoria, sin adelantarse", archivo, MADV_RANDOM);
    posix_fadvise(archivo, 0, 0, POSIX_FADV_DONTNEED);
    leer("del disco, como siempre", archivo, MADV_NORMAL);
}
