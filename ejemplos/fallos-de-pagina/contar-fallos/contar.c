#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>

enum { PAGINAS = 1000 };

static long menores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

int main(void) {
    volatile char *p = mmap(NULL, PAGINAS * 4096, PROT_READ | PROT_WRITE,
                            MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise((void *)p, PAGINAS * 4096, MADV_NOHUGEPAGE);

    long f[5];
    f[0] = menores();
    f[0] = menores();                                          // la primera llamada también falla
    for (int i = 0; i < PAGINAS; i++) (void)p[i * 4096];       // leer un byte de cada página
    f[1] = menores();
    for (int i = 0; i < PAGINAS; i++) (void)p[i * 4096];       // volver a leerlo
    f[2] = menores();
    for (int i = 0; i < PAGINAS; i++) p[i * 4096] = 1;         // escribirlo
    f[3] = menores();
    for (int i = 0; i < PAGINAS; i++) p[i * 4096] = 2;         // volver a escribirlo
    f[4] = menores();

    const char *que[] = {"leer", "volver a leer", "escribir", "volver a escribir"};
    for (int k = 0; k < 4; k++)
        printf("%-18s %4ld fallos\n", que[k], f[k + 1] - f[k]);
}
