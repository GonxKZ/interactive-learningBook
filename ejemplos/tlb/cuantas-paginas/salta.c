#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

enum { MAX = 65536, PASOS = 200000, VECES = 40, DOS_MIB = 2 * 1024 * 1024 };

static double ns(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Desordena los números del 0 al n-1 de modo que, siguiéndolos, se dé una sola vuelta.
static void barajar(int *orden, int n) {
    for (int i = 0; i < n; i++) orden[i] = i;
    for (int i = n - 1; i > 0; i--) {
        int j = rand() % i, x = orden[i];
        orden[i] = orden[j];
        orden[j] = x;
    }
}

// region: circuito
// En cada página se usa una sola línea de 64 bytes, elegida al azar. Ahí se guarda
// la dirección de la línea de la página siguiente, y la última lleva a la primera.
static void **circuito(char *region, const int *linea, const int *orden, int n) {
    for (int i = 0; i < n; i++) {
        int esta = orden[i], otra = orden[(i + 1) % n];
        void **sitio = (void **)(region + esta * 4096L + linea[esta] * 64);
        *sitio = region + otra * 4096L + linea[otra] * 64;
    }
    return (void **)(region + orden[0] * 4096L + linea[orden[0]] * 64);
}

static double por_lectura(void **p) {
    double mejor = 1e9;
    for (int i = 0; i < 2 * MAX; i++) p = *p;       // calentar
    for (int v = 0; v < VECES; v++) {
        double antes = ns();
        for (int i = 0; i < PASOS; i++) p = *p;     // cada lectura espera a la anterior
        double tarda = (ns() - antes) / PASOS;
        if (tarda < mejor) mejor = tarda;
    }
    __asm__ volatile("" : : "r"(p));                // que el compilador no borre el bucle
    return mejor;
}
// endregion

// region: pedir
// 256 MiB que empiezan en un múltiplo de 2 MiB, con páginas de un tamaño o del otro.
static char *pedir(int consejo) {
    size_t bytes = MAX * 4096L;
    char *p = mmap(NULL, bytes + DOS_MIB, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    p += DOS_MIB - (uintptr_t)p % DOS_MIB;
    madvise(p, bytes, consejo);
    return p;
}
// endregion

int main(void) {
    static int orden[MAX], linea[MAX];
    for (int i = 0; i < MAX; i++) linea[i] = rand() % 64;

    char *chicas = pedir(MADV_NOHUGEPAGE), *grandes = pedir(MADV_HUGEPAGE);
    barajar(orden, MAX);
    double antes = ns();
    for (int i = 0; i < MAX; i++) chicas[orden[i] * 4096L] = 1;
    double primera = (ns() - antes) / MAX;
    for (int i = 0; i < MAX; i++) grandes[orden[i] * 4096L] = 1;

    printf("páginas    abarcan   de 4 KiB   de 2 MiB\n");
    int casos[] = {16, 32, 48, 64, 72, 80, 96, 128, 256, 512, 1024, 2048, 2560,
                   3072, 3584, 4096, 6144, 8192, 16384, 65536};
    for (size_t c = 0; c < sizeof casos / sizeof casos[0]; c++) {
        int n = casos[c];
        barajar(orden, n);
        double a = por_lectura(circuito(chicas, linea, orden, n));
        double b = por_lectura(circuito(grandes, linea, orden, n));
        printf("%7d %6d KiB %7.1f ns %7.1f ns\n", n, n * 4, a, b);
    }
    printf("la primera vez que se toca una página de 4 KiB: %.0f ns\n", primera);
}
