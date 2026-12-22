#include <stdio.h>
#include <time.h>

void bloque(void);
void cadena(void);

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

int main(void) {
    double ciclo = 1e12, mejor = 1e12;
    for (int i = 0; i < 40000; i++) {
        double antes = ahora();
        for (int j = 0; j < 4; j++) cadena();
        double tarda = (ahora() - antes) / 4000;
        if (tarda < ciclo) ciclo = tarda;
    }
    for (int i = 0; i < 12000; i++) {
        double antes = ahora();
        for (int j = 0; j < 4; j++) bloque();
        double tarda = (ahora() - antes) / (4.0 * 2 * PARES);
        if (tarda < mejor) mejor = tarda;
    }
    printf("%6d instrucciones (%3d KiB de código): %.1f por ciclo\n", 2 * PARES, 6 * PARES / 1024, ciclo / mejor);
}
