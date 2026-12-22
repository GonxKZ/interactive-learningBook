#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>

enum { PAGINA = 4096, PAGINAS = 36864, BLOQUE = 4096, VUELTAS = 3 };

static long fallos_mayores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_majflt;
}

int main(void) {
    int fd = open("datos", O_RDONLY);
    char *p = mmap(NULL, (long)PAGINAS * PAGINA, PROT_READ, MAP_SHARED, fd, 0);
    madvise(p, (long)PAGINAS * PAGINA, MADV_RANDOM);
    long suma = 0;
    // region: bloques
    for (long bloque = 0; bloque < PAGINAS; bloque += BLOQUE) {
        for (int vuelta = 1; vuelta <= VUELTAS; vuelta++) {
            for (long i = bloque; i < bloque + BLOQUE; i++) {
                suma += p[i * PAGINA];
            }
        }
    }
    // endregion
    printf("%d accesos, %ld fallos mayores\n", PAGINAS * VUELTAS,
           fallos_mayores());
    return suma == 1;
}
