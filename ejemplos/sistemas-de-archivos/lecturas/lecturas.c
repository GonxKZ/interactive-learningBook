#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>

enum { TOTAL = 64 << 20, MAYOR = 1 << 20 };

static alignas(MAYOR) char datos[MAYOR];

static double milisegundos() {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

// Lee 64 MiB en trozos de ese tamaño y dice cuánto ha tardado.
static double medir(int fd, long trozo, bool al_azar) {
    long trozos = lseek(fd, 0, SEEK_END) / trozo;
    double inicio = milisegundos();
    for (long i = 0; i < TOTAL / trozo; i++) {
        long cual = al_azar ? random() % trozos : i;
        if (pread(fd, datos, trozo, cual * trozo) != trozo) perror("pread");
    }
    return milisegundos() - inicio;
}

int main(int argc, char **argv) {
    int fd = argc > 1 ? open(argv[1], O_RDONLY | O_DIRECT) : -1;
    if (fd < 0) return 1;
    for (int vez = 1; vez <= 3; vez++) {
        printf("al azar, de 4 KiB: %4.0f ms   ", medir(fd, 4096, true));
        printf("seguido, de 4 KiB: %4.0f ms   ", medir(fd, 4096, false));
        printf("seguido, de 1 MiB: %3.0f ms\n", medir(fd, MAYOR, false));
    }
}
