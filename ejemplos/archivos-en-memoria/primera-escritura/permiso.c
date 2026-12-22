#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 1000 };

// Fallos de página menores que lleva el proceso.
static long menores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

static void leer(const char *p) {
    long antes = menores();
    int suma = 0;
    for (int i = 0; i < PAGINAS; i++) suma += p[i * PAGINA];
    printf("leer             %4ld fallos (suma %d)\n", menores() - antes, suma);
}

static void escribir(const char *cuando, char *p) {
    long antes = menores();
    for (int i = 0; i < PAGINAS; i++) p[i * PAGINA] = 1;
    printf("%s  %4ld fallos\n", cuando, menores() - antes);
}

int main(int argc, char *argv[]) {
    static const char ceros[PAGINA];
    if (argc != 2) return 2;
    int fd = open(argv[1], O_RDWR | O_CREAT | O_TRUNC, 0600);
    for (int i = 0; i < PAGINAS; i++) {
        if (write(fd, ceros, PAGINA) != PAGINA) return 1;
    }
    fsync(fd);
    char *p = mmap(NULL, PAGINAS * PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED,
                   fd, 0);
    if (p == MAP_FAILED) return 1;
    // region: vueltas
    leer(p);
    escribir("escribir       ", p);
    escribir("escribir       ", p);
    msync(p, PAGINAS * PAGINA, MS_SYNC);
    escribir("tras msync     ", p);
    // endregion
}
