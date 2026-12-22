#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

constexpr int VECES = 1 << 16;
constexpr size_t MAYOR = 4096;

static unsigned char *zona;
static size_t avance;

static void *pedir(size_t n) {
    void *p = zona + avance;
    avance += n;
    return p;
}

static volatile char leido;

static void usar(char *p, int valor, size_t n) {
    memset(p, valor, n);
    leido = p[n / 2];
}

// region: tres-maneras
static void con_malloc(size_t n) {
    for (int i = 0; i < VECES; i++) {
        char *p = malloc(n);
        if (p == nullptr) exit(1);
        usar(p, i, n);
        free(p);
    }
}

static void arena_sin_vaciar(size_t n) {
    avance = 0;
    for (int i = 0; i < VECES; i++) usar(pedir(n), i, n);
}

static void arena_vaciada(size_t n) {
    for (int i = 0; i < VECES; i++) {
        if (i % 8 == 0) avance = 0;
        usar(pedir(n), i, n);
    }
}
// endregion

static double medir(void (*trabajo)(size_t), size_t n) {
    double mejor = 1e18;
    for (int vez = 0; vez < 40; vez++) {
        struct timespec a, b;
        clock_gettime(CLOCK_THREAD_CPUTIME_ID, &a);
        trabajo(n);
        clock_gettime(CLOCK_THREAD_CPUTIME_ID, &b);
        double ns = (b.tv_sec - a.tv_sec) * 1e9 + (b.tv_nsec - a.tv_nsec);
        if (ns < mejor) mejor = ns;
    }
    return mejor / VECES;
}

int main(void) {
    zona = mmap(nullptr, VECES * MAYOR, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (zona == MAP_FAILED) return 1;
    printf("ns por objeto   malloc y free   arena sin vaciar   vaciada cada 8\n");
    for (size_t n = 64; n <= MAYOR; n *= 4) {
        printf("%4zu bytes %17.1f %18.1f %16.1f\n", n, medir(con_malloc, n), medir(arena_sin_vaciar, n),
               medir(arena_vaciada, n));
    }
}
