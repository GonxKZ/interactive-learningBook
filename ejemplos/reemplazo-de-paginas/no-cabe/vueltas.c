#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>

enum { PAGINA = 4096, MIB = 1 << 20 };

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static long fallos_mayores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_majflt;
}

int main(int argc, char *argv[]) {
    int mib = argc > 1 ? atoi(argv[1]) : 1;
    long bytes = (long)mib * MIB, suma = 0;
    int fd = open("datos", O_RDONLY);
    char *p = mmap(NULL, bytes, PROT_READ, MAP_SHARED, fd, 0);
    madvise(p, bytes, MADV_RANDOM); // que no adelante páginas
    printf("%d MiB, %ld páginas\n", mib, bytes / PAGINA);

    // region: vueltas
    for (int vuelta = 1; vuelta <= 3; vuelta++) {
        double antes = milisegundos();
        long fallos = fallos_mayores();
        for (long i = 0; i < bytes; i += PAGINA) {
            suma += p[i]; // toca una vez cada página, en orden
        }
        printf("vuelta %d: %6.1f ms, %5ld fallos mayores\n", vuelta,
               milisegundos() - antes, fallos_mayores() - fallos);
    }
    // endregion
    return suma == 1;
}
