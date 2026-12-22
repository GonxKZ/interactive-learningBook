#include <stdio.h>
#include <stdlib.h>
#include <time.h>

void cambia(void **guarda, void *sigue);

static void *cima[2];

static void contesta(void) {
    for (;;) cambia(&cima[1], cima[0]);
}

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

int main(void) {
    enum { VUELTAS = 1000000 };
    void **p = (void **)((char *)aligned_alloc(16, 65536) + 65536);
    *--p = nullptr;
    *--p = (void *)contesta;
    for (int i = 0; i < 6; i++) *--p = nullptr;
    cima[1] = p;

    double mejor = 1e30;
    for (int r = 0; r < 25; r++) {
        double antes = ahora();
        for (int i = 0; i < VUELTAS; i++) cambia(&cima[0], cima[1]);
        double t = (ahora() - antes) / VUELTAS / 2;
        if (t < mejor) mejor = t;
    }
    printf("%.1f ns por cambio\n", mejor);
    return 0;
}
