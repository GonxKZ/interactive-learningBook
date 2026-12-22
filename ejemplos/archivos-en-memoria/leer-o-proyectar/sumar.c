#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { TAMANO = 128 << 20, VECES = 9 }; // 128 MiB

static uint64_t sumar(const uint64_t *v, long bytes) {
    uint64_t suma = 0;
    for (long i = 0; i < bytes / 8; i++) {
        suma += v[i];
    }
    return suma;
}

// region: leer
static uint64_t con_read(int fd, long trozo) {
    uint64_t suma = 0;
    uint64_t *buf = malloc(trozo);
    ssize_t n;
    lseek(fd, 0, SEEK_SET);
    while ((n = read(fd, buf, trozo)) > 0) {
        suma += sumar(buf, n);
    }
    free(buf);
    return suma;
}
// endregion

// region: proyectar
static uint64_t con_mmap(int fd) {
    uint64_t *p = mmap(NULL, TAMANO, PROT_READ, MAP_SHARED, fd, 0);
    uint64_t suma = sumar(p, TAMANO);
    munmap(p, TAMANO);
    return suma;
}
// endregion

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

// El tiempo mediano de VECES sumas. Con trozo 0, proyecta el archivo.
static double medir(int fd, long trozo, int olvidar) {
    static uint64_t esperada;
    double t[VECES];
    for (int i = 0; i < VECES; i++) {
        if (olvidar) posix_fadvise(fd, 0, 0, POSIX_FADV_DONTNEED);
        double antes = milisegundos();
        uint64_t suma = trozo ? con_read(fd, trozo) : con_mmap(fd);
        double tarda = milisegundos() - antes;
        if (esperada == 0) esperada = suma;
        if (suma != esperada) abort(); // las tres formas leen lo mismo
        int j = i;
        while (j > 0 && t[j - 1] > tarda) {
            t[j] = t[j - 1];
            j--;
        }
        t[j] = tarda;
    }
    return t[VECES / 2];
}

int main(int argc, char *argv[]) {
    int olvidar = argc > 1 && strcmp(argv[1], "disco") == 0;
    int fd = open("datos", O_RDONLY);
    con_mmap(fd);
    printf("read de 4 KiB     %6.1f ms\n", medir(fd, 4 << 10, olvidar));
    printf("read de 128 KiB   %6.1f ms\n", medir(fd, 128 << 10, olvidar));
    printf("mmap              %6.1f ms\n", medir(fd, 0, olvidar));
}
