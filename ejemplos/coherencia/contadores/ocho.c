// Un contador por hilo: todos en la misma línea o cada uno en la suya.
#include "medir.h"

#define SUMAS 20000

alignas(64) static volatile uint64_t casilla[HILOS * 8];
static int separacion;  // casillas entre un contador y el siguiente

static void suma(int hilo) {
    volatile uint64_t *contador = &casilla[hilo * separacion];
    for (int i = 0; i < SUMAS; i++)
        *contador = *contador + 1;
}

int main(void) {
    puts("ns por suma   misma línea   una línea cada uno");
    for (int hilos = 1; hilos <= HILOS; hilos *= 2) {
        separacion = 1;
        double juntos = medir(hilos, suma) / SUMAS;
        separacion = 8;
        double aparte = medir(hilos, suma) / SUMAS;
        printf("%d hilo%s %14.2f %20.2f\n", hilos, hilos == 1 ? " " : "s", juntos, aparte);
    }
}
