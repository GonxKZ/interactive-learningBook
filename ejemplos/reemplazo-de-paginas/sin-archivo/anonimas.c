#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>

enum { PAGINA = 4096, MIB = 1 << 20 };

static long fallos_mayores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_majflt;
}

int main(void) {
    long bytes = 128L * MIB;
    char *p = mmap(NULL, bytes, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) return 1;
    madvise(p, bytes, MADV_NOHUGEPAGE); // páginas de 4096 bytes, y no de 2 MiB
    printf("%ld páginas\n", bytes / PAGINA);
    // region: vueltas
    for (int vuelta = 1; vuelta <= 3; vuelta++) {
        long antes = fallos_mayores();
        for (long i = 0; i < bytes; i += PAGINA) p[i]++;
        printf("vuelta %d: %ld fallos mayores\n", vuelta,
               fallos_mayores() - antes);
    }
    // endregion
}
