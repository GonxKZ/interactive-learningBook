#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 32768, SALTOS = 500 };

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static void medir(int fd, int consejo, const char *nombre) {
    static unsigned char esta[PAGINAS];
    size_t bytes = (size_t)PAGINAS * PAGINA;
    posix_fadvise(fd, 0, 0, POSIX_FADV_DONTNEED); // empieza fuera de la memoria
    // region: saltos
    unsigned char *p = mmap(NULL, bytes, PROT_READ, MAP_SHARED, fd, 0);
    madvise(p, bytes, consejo);
    srand(7);
    int suma = 0;
    double antes = milisegundos();
    for (int i = 0; i < SALTOS; i++) {
        suma += p[(size_t)(rand() % PAGINAS) * PAGINA];
    }
    double tarda = milisegundos() - antes;
    // endregion
    int traidas = 0;
    mincore(p, bytes, esta);
    for (int i = 0; i < PAGINAS; i++) traidas += esta[i] & 1;
    printf("%s: %.0f ms y %d páginas traídas (suma %d)\n", nombre, tarda, traidas, suma);
    munmap(p, bytes);
}

int main(void) {
    int fd = open("datos", O_RDONLY);
    medir(fd, MADV_NORMAL, "sin consejo");
    medir(fd, MADV_RANDOM, "MADV_RANDOM");
}
