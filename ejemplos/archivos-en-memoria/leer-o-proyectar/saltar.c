#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { TAMANO = 128 << 20, ACCESOS = 1000000 };

static double nanosegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    int fd = open("datos", O_RDONLY);
    int64_t *p = mmap(NULL, TAMANO, PROT_READ, MAP_SHARED, fd, 0);
    long numeros = TAMANO / sizeof *p;
    int64_t n, a = 0, b = 0;

    // region: pread
    srand(7);
    double t0 = nanosegundos();
    for (int i = 0; i < ACCESOS; i++) {
        long cual = rand() % numeros;
        if (pread(fd, &n, sizeof n, cual * sizeof n) != sizeof n) return 1;
        a ^= n;
    }
    double t1 = nanosegundos();
    printf("pread: %.0f ns por número\n", (t1 - t0) / ACCESOS);
    // endregion

    // region: mmap
    for (int vuelta = 1; vuelta <= 2; vuelta++) {
        b = 0;
        srand(7);
        t0 = nanosegundos();
        for (int i = 0; i < ACCESOS; i++) {
            b ^= p[rand() % numeros];
        }
        t1 = nanosegundos();
        printf("mmap, vuelta %d: %.0f ns por número\n", vuelta, (t1 - t0) / ACCESOS);
    }
    // endregion
    return a != b;
}
