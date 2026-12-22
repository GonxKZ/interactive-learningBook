#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>

enum { PAGINAS = 262144 };                       // 1 GiB

static long fallos(void) {
    struct rusage u;
    getrusage(RUSAGE_SELF, &u);
    return u.ru_minflt;
}

// Lo que ocupan las tablas de páginas de este proceso, en KiB.
static long tablas(void) {
    char linea[256];
    long kib = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (fgets(linea, sizeof linea, f)) sscanf(linea, "VmPTE: %ld", &kib);
    fclose(f);
    return kib;
}

// region: caso
static void caso(const char *padre, int escritas, int leidas) {
    // Una página prohibida a cada lado, para que el núcleo no junte esta región con otra.
    char *todo = mmap(NULL, (PAGINAS + 2) * 4096L, PROT_NONE,
                      MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    volatile char *p = todo + 4096;
    madvise((void *)p, PAGINAS * 4096L, MADV_NOHUGEPAGE);
    mprotect((void *)p, PAGINAS * 4096L, PROT_READ | PROT_WRITE);

    for (int i = 0; i < escritas; i++) p[i * 4096L] = 1;
    for (int i = 0; i < leidas; i++) (void)p[i * 4096L];
    printf("%-26s %8ld KiB", padre, tablas());
    fflush(stdout);

    if (fork() == 0) {
        long suyas = tablas();                   // recién nacido, sin tocar la región
        long antes = fallos();
        antes = fallos();                        // la segunda ya no estrena nada al preguntar
        for (int i = 0; i < 1000; i++) (void)p[i * 4096L];
        printf(" %8ld KiB %8ld fallos\n", suyas, fallos() - antes);
        fflush(stdout);
        _exit(0);
    }
    wait(NULL);
    munmap(todo, (PAGINAS + 2) * 4096L);
}
// endregion

int main(void) {
    printf("%-26s %12s %12s   %s\n", "", "tablas", "tablas", "el hijo lee");
    printf("%-26s %12s %12s   %s\n", "el padre, con 1 GiB", "del padre", "del hijo", "mil páginas");
    caso("lo pide y no lo toca", 0, 0);
    caso("lo lee entero", 0, PAGINAS);
    caso("escribe en una, lee todas", 1, PAGINAS);
    caso("escribe en todas", PAGINAS, 0);
}
