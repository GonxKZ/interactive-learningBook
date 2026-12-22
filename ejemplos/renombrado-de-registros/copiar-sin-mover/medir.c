#include <stdio.h>
#include <time.h>

// Las tres están en copias.s.
long sumas(long vueltas, long nada);
long copias(long vueltas, long nada);
long suma(long vueltas, long sumando);

#define VUELTAS 5000
#define TANDAS 5000

// Nanosegundos por vuelta en la tanda más rápida, la que menos estorbos ha tenido.
static double cronometrar(long bucle(long, long)) {
    double mejor = 1e9;
    for (int i = 0; i < TANDAS; i++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        bucle(VUELTAS, 5);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9
                  + (despues.tv_nsec - antes.tv_nsec);
        if (ns / VUELTAS < mejor) mejor = ns / VUELTAS;
    }
    return mejor;
}

int main(void) {
    cronometrar(suma);                      // para que el reloj del núcleo suba del todo
    double ciclo = cronometrar(suma) / 8;
    printf("16 sumas encadenadas:  %.1f ciclos por vuelta\n", cronometrar(sumas) / ciclo);
    printf("16 copias encadenadas: %.1f ciclos por vuelta\n", cronometrar(copias) / ciclo);
}
