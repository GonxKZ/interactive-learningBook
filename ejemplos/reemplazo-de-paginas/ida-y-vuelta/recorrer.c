#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/resource.h>

enum { PAGINA = 4096, PAGINAS = 36864 }; // 144 MiB

static long fallos_mayores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_majflt;
}

int main(int argc, char *argv[]) {
    int volver = argc > 1 && strcmp(argv[1], "ida-y-vuelta") == 0;
    int fd = open("datos", O_RDONLY);
    char *p = mmap(NULL, (long)PAGINAS * PAGINA, PROT_READ, MAP_SHARED, fd, 0);
    madvise(p, (long)PAGINAS * PAGINA, MADV_RANDOM);
    long suma = 0;
    // region: recorrer
    for (int vuelta = 1; vuelta <= 4; vuelta++) {
        long fallos = fallos_mayores();
        for (long i = 0; i < PAGINAS; i++) {
            long cual = volver && vuelta % 2 == 0 ? PAGINAS - 1 - i : i;
            suma += p[cual * PAGINA];
        }
        printf("vuelta %d: %5ld fallos mayores\n", vuelta,
               fallos_mayores() - fallos);
    }
    // endregion
    return suma == 1;
}
