#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <time.h>

enum { BYTES = 100 * 1024 * 1024 };

static double ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static long menores(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

static void probar(const char *como, int opcion) {
    double inicio = ms();
    volatile char *p = mmap(NULL, BYTES, PROT_READ | PROT_WRITE,
                            MAP_PRIVATE | MAP_ANONYMOUS | opcion, -1, 0);
    double pedida = ms();
    long antes = menores();
    for (int i = 0; i < BYTES; i += 4096) p[i] = 1;
    long fallos = menores() - antes;
    printf("%-18s mmap %6.2f ms   escribir %6.2f ms   %5ld fallos\n",
           como, pedida - inicio, ms() - pedida, fallos);
    munmap((void *)p, BYTES);
}

int main(void) {
    probar("(calentar)", 0);
    probar("a demanda", 0);
    probar("con MAP_POPULATE", MAP_POPULATE);
}
