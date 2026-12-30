#include <stdio.h>
#include <time.h>

static inline void llenar(float *x, int n) {
    unsigned z = 1;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;
    }
}

static inline double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec * 1e-6;
}

// Repite la suma y se queda con la vez más rápida.
#define MEDIR(nombre, veces, cuenta)                                    \
    do {                                                                \
        double mejor = 1e30;                                            \
        float s = 0;                                                    \
        for (int vez = 0; vez < (veces); vez++) {                       \
            double antes = ahora();                                     \
            s = (cuenta);                                               \
            double tarda = ahora() - antes;                             \
            if (tarda < mejor) mejor = tarda;                           \
        }                                                               \
        printf("%-34s %8.2f ms   %.1f\n", nombre, mejor, (double)s);    \
    } while (0)
