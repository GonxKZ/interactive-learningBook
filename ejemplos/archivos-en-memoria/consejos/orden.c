#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { PAGINA = 4096, TAMANO = 128 << 20 };

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static void recorrer(int fd, int consejo, const char *nombre) {
    posix_fadvise(fd, 0, 0, POSIX_FADV_DONTNEED); // empieza fuera de la memoria
    unsigned char *p = mmap(NULL, TAMANO, PROT_READ, MAP_SHARED, fd, 0);
    madvise(p, TAMANO, consejo);
    int suma = 0;
    double antes = milisegundos();
    for (int i = 0; i < TAMANO; i += PAGINA) {
        suma += p[i];
    }
    printf("%s: %.0f ms (suma %d)\n", nombre, milisegundos() - antes, suma);
    munmap(p, TAMANO);
}

int main(void) {
    int fd = open("datos", O_RDONLY);
    recorrer(fd, MADV_NORMAL, "sin consejo");
    recorrer(fd, MADV_RANDOM, "MADV_RANDOM");
}
