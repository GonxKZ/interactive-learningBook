#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>

enum { PAGINAS = 1024, MITAD = 512 };
static volatile char *p;

// Marcos en los que ha escrito este proceso y que no comparte con nadie.
static long propios(void) {
    char linea[256];
    long kib = 0;
    FILE *f = fopen("/proc/self/smaps_rollup", "r");
    while (f && fgets(linea, sizeof linea, f)) sscanf(linea, "Private_Dirty: %ld", &kib);
    if (f) fclose(f);
    return kib / 4;
}

// Lee o escribe un byte en las páginas de la `desde` a la `hasta`, sin contar la última.
static void tocar(const char *que, int desde, int hasta, int escribir) {
    struct rusage a, b;
    long antes = propios();
    getrusage(RUSAGE_SELF, &a);
    for (int i = desde; i < hasta; i++) {
        if (escribir) p[i * 4096] = 1;
        else (void)p[i * 4096];
    }
    getrusage(RUSAGE_SELF, &b);
    long fallos = b.ru_minflt - a.ru_minflt;
    printf("%-40s %4ld fallos  %4ld marcos propios más\n", que, fallos, propios() - antes);
    fflush(stdout);
}

int main(void) {
    p = mmap(NULL, PAGINAS * 4096, PROT_READ | PROT_WRITE,
             MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise((void *)p, PAGINAS * 4096, MADV_NOHUGEPAGE);
    tocar("(calentar)", 0, 0, 1);

    tocar("1. leer las 1024", 0, PAGINAS, 0);
    tocar("2. escribir en la primera mitad", 0, MITAD, 1);
    if (fork() == 0) {
        tocar("(calentar el hijo)", 0, 0, 1);
        tocar("3. el hijo escribe en 100 escritas", 0, 100, 1);
        tocar("4. y en 50 de las que solo se leyeron", MITAD, MITAD + 50, 1);
        _exit(0);
    }
    wait(NULL);
    tocar("(calentar el padre)", 0, 0, 1);
    tocar("5. el padre, en la primera mitad", 0, MITAD, 1);
    tocar("6. el padre, en la segunda", MITAD, PAGINAS, 1);
}
