#include <stdio.h>
#include <time.h>

// Las cinco están en cero.s.
long seguidas(long vueltas, long factor);
long con_and(long vueltas, long factor);
long con_mov(long vueltas, long factor);
long con_xor(long vueltas, long factor);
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
    printf("seguidas:           %.1f ciclos por vuelta\n", cronometrar(seguidas) / ciclo);
    printf("con and eax, 0:     %.1f ciclos por vuelta\n", cronometrar(con_and) / ciclo);
    printf("con mov eax, 0:     %.1f ciclos por vuelta\n", cronometrar(con_mov) / ciclo);
    printf("con xor eax, eax:   %.1f ciclos por vuelta\n", cronometrar(con_xor) / ciclo);
}
