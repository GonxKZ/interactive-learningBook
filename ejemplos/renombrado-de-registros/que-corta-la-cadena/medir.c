#include <stdio.h>
#include <time.h>

// Están todas en cadenas.s.
typedef long bucle(long vueltas, long factor, const long *tres);
extern bucle carga, suma_otro, suma_propio, resta, media, suma;

#define VUELTAS 5000
#define TANDAS 5000

static const long tres = 3;

static double cronometrar(bucle *b) {
    double mejor = 1e9;
    for (int i = 0; i < TANDAS; i++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        b(VUELTAS, 5, &tres);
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
    printf("mov rax, [rdx]     %.1f ciclos por multiplicación\n", cronometrar(carga) / 4 / ciclo);
    printf("lea rax, [rsi + 3] %.1f ciclos por multiplicación\n", cronometrar(suma_otro) / 4 / ciclo);
    printf("lea rax, [rax + 3] %.1f ciclos por multiplicación\n", cronometrar(suma_propio) / 4 / ciclo);
    printf("sub rax, rax       %.1f ciclos por multiplicación\n", cronometrar(resta) / 4 / ciclo);
    printf("mov ax, 3          %.1f ciclos por multiplicación\n", cronometrar(media) / 4 / ciclo);
}
