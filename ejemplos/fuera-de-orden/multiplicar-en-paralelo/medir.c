#include <stdio.h>
#include <time.h>

// Están todas en productos.s.
typedef long bucle(long vueltas, long factor);
extern bucle una_cadena, dos_cadenas, cuatro_cadenas, ocho_cadenas;

#define VUELTAS 5000
#define TANDAS 20000
#define BUCLES 4

static double cronometrar(bucle *b) {
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    b(VUELTAS, 5);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return ((despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec)) / VUELTAS;
}

int main(void) {
    const struct { const char *nombre; bucle *b; int productos; } casos[BUCLES] = {
        {"una cadena", una_cadena, 8},
        {"dos cadenas", dos_cadenas, 8},
        {"cuatro cadenas", cuatro_cadenas, 8},
        {"ocho cadenas", ocho_cadenas, 8},
    };
    double mejor[BUCLES];
    for (int i = 0; i < BUCLES; i++) mejor[i] = 1e9;
    // En cada tanda se miden todos una vez, y de cada uno queda la tanda más rápida.
    for (int t = 0; t < TANDAS; t++)
        for (int i = 0; i < BUCLES; i++) {
            double ns = cronometrar(casos[i].b);
            if (ns < mejor[i]) mejor[i] = ns;
        }
    double ciclo = mejor[0] / 24;      // ocho productos encadenados, a tres ciclos cada uno
    for (int i = 0; i < BUCLES; i++)
        printf("%-15s %5.2f ciclos, %.2f productos por ciclo\n", casos[i].nombre, mejor[i] / ciclo,
               casos[i].productos * ciclo / mejor[i]);
}
