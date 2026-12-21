#include <stdio.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

enum { PAGINAS = 25600 };                // 100 MiB
static volatile char *p;

static double us(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

// region: recorrer
// Toca una vez cada página y cuenta los fallos y el tiempo.
static void recorrer(const char *quien, int escribir) {
    struct rusage a, b;
    getrusage(RUSAGE_SELF, &a);
    double antes = us();
    for (int i = 0; i < PAGINAS; i++) {
        if (escribir) p[i * 4096L] = 'x';
        else (void)p[i * 4096L];
    }
    double tarda = us() - antes;
    getrusage(RUSAGE_SELF, &b);
    printf("%-34s %6ld fallos  %5.2f µs por página\n",
           quien, b.ru_minflt - a.ru_minflt, tarda / PAGINAS);
    fflush(stdout);                      // que el hijo no herede texto sin escribir
}
// endregion

int main(void) {
    p = mmap(NULL, PAGINAS * 4096L, PROT_READ | PROT_WRITE,
             MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise((void *)p, PAGINAS * 4096L, MADV_NOHUGEPAGE);
    recorrer("escribir por primera vez", 1);

    // region: fork
    pid_t hijo = fork();
    if (hijo == 0) {
        recorrer("el hijo lee", 0);
        recorrer("el hijo escribe", 1);
        recorrer("el hijo vuelve a escribir", 1);
        _exit(0);
    }
    waitpid(hijo, NULL, 0);              // el hijo ya no existe
    recorrer("el padre escribe", 1);
    recorrer("el padre vuelve a escribir", 1);
    // endregion
}
