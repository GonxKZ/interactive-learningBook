#include <malloc.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

enum { MIDE = 1 << 20, VUELTAS = 400 };

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e6 + (double)t.tv_nsec * 1e-3;
}

// region: vueltas
// Toca una vez cada página, para que haga falta memoria de verdad.
static void tocar(char *p) {
    for (int i = 0; i < MIDE; i += 4096) p[i] = 1;
}

static void quedarsela(void) {
    static char *p;
    if (p == nullptr) p = malloc(MIDE);
    tocar(p);
}

static void con_munmap(void) {
    char *p = mmap(nullptr, MIDE, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    tocar(p);
    munmap(p, MIDE);
}

static void con_madvise(void) {
    static char *p;
    if (p == nullptr) p = mmap(nullptr, MIDE, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    tocar(p);
    madvise(p, MIDE, MADV_DONTNEED);
}
// endregion

static void medir(const char *nombre, void (*vuelta)(void)) {
    double mejor = 1e18;
    for (int repeticion = 0; repeticion < 20; repeticion++) {
        double inicio = ahora();
        for (int i = 0; i < VUELTAS; i++) vuelta();
        double tarda = (ahora() - inicio) / VUELTAS;
        if (tarda < mejor) mejor = tarda;
    }
    printf("%s %7.1f µs\n", nombre, mejor);
}

int main(void) {
    medir("quedársela   ", quedarsela);
    medir("con madvise  ", con_madvise);
    medir("con munmap   ", con_munmap);
}
