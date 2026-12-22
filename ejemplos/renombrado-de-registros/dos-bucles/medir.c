#include <stdio.h>
#include <time.h>

// Las tres están en bucles.s.
long encadenado(long vueltas, long factor);
long desde_cero(long vueltas, long factor);
long suma(long vueltas, long sumando);

#define VUELTAS 5000
#define TANDAS 5000

// region: cronometro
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
// endregion

int main(void) {
    cronometrar(suma);                      // para que el reloj del núcleo suba del todo
    double ciclo = cronometrar(suma) / 8;
    double a = cronometrar(encadenado) / 4;
    double b = cronometrar(desde_cero) / 4;
    printf("encadenado: %.3f ns por multiplicación, %.1f ciclos\n", a, a / ciclo);
    printf("desde cero: %.3f ns por multiplicación, %.1f ciclos\n", b, b / ciclo);
}
