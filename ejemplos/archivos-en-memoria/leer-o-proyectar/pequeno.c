#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { VECES = 200000 };

static double microsegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

int main(void) {
    static char buf[4096];
    int fd = open("datos", O_RDONLY);
    int suma = 0;

    double t0 = microsegundos();
    // region: leer
    for (int i = 0; i < VECES; i++) {
        if (pread(fd, buf, sizeof buf, 0) != sizeof buf) return 1;
        suma += buf[i % 4096];
    }
    // endregion
    double t1 = microsegundos();
    // region: proyectar
    for (int i = 0; i < VECES; i++) {
        char *p = mmap(NULL, 4096, PROT_READ, MAP_SHARED, fd, 0);
        suma -= p[i % 4096];
        munmap(p, 4096);
    }
    // endregion
    double t2 = microsegundos();
    printf("pread de una página:       %.2f us\n", (t1 - t0) / VECES);
    printf("mmap, un acceso y munmap:  %.2f us\n", (t2 - t1) / VECES);
    return suma;
}
