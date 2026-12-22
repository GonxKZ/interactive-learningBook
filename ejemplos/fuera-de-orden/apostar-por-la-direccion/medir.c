#include <stdio.h>
#include <time.h>

// Están todas en apuesta.s.
typedef long bucle(long vueltas, long *sitio, long uno);
extern bucle otro_sitio, esperando, donde_se_lee, suma;

#define BUCLES 4

#define VUELTAS 2000
#define TANDAS 5000

static double cronometrar(bucle *b) {
    alignas(64) static long sitio[16];      // el 0 que se lee y, 64 bytes más allá, donde se escribe
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    b(VUELTAS, sitio, 1);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return ((despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec)) / VUELTAS;
}

int main(void) {
    bucle *const bucles[BUCLES] = {suma, otro_sitio, esperando, donde_se_lee};
    double mejor[BUCLES] = {1e9, 1e9, 1e9, 1e9};
    for (int t = 0; t < TANDAS; t++)
        for (int b = 0; b < BUCLES; b++) {
            double ns = cronometrar(bucles[b]);
            if (ns < mejor[b]) mejor[b] = ns;
        }
    double ciclo = mejor[0] / 8;            // ocho sumas encadenadas tardan ocho ciclos
    printf("escribe en otro sitio:           %4.1f ciclos por vuelta\n", mejor[1] / ciclo);
    printf("la lectura, obligada a esperar:  %4.1f ciclos por vuelta\n", mejor[2] / ciclo);
    printf("escribe en el sitio que se lee:  %4.1f ciclos por vuelta\n", mejor[3] / ciclo);
}
