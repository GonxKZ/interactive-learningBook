#include <stdio.h>
#include <time.h>

// Están todas en memoria.s.
typedef long bucle(long vueltas, long *sitio);
extern bucle por_registro, misma_direccion, dos_mitades, suma;

#define VUELTAS 2000
#define TANDAS 10000

static double cronometrar(bucle *b) {
    static long sitio;
    double mejor = 1e9;
    for (int i = 0; i < TANDAS; i++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        b(VUELTAS, &sitio);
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
    printf("sin salir de rax:        %4.1f ciclos por suma\n", cronometrar(por_registro) / 4 / ciclo);
    printf("guarda 8 y lee 8:        %4.1f ciclos por suma\n", cronometrar(misma_direccion) / 4 / ciclo);
    printf("guarda 4 y 4, lee 8:     %4.1f ciclos por suma\n", cronometrar(dos_mitades) / 4 / ciclo);
}
