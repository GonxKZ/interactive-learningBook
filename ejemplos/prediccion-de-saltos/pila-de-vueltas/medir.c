#include <stdint.h>
#include <stdio.h>
#include <time.h>

long baja(int fondo, uint64_t camino); // en baja.c

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    static volatile long resultado;
    for (int fondo = 8; fondo <= 64; fondo += 8) {
        double menor = 1e12;
        for (int vez = 0; vez < 20000; vez++) {
            double antes = nanosegundos();
            for (int i = 0; i < 20; i++)
                resultado = baja(fondo, 0x9e3779b97f4a7c15);
            double tarda = nanosegundos() - antes;
            if (tarda < menor)
                menor = tarda;
        }
        printf("%2d llamadas de fondo: %.2f ns cada una\n", fondo, menor / 20 / fondo);
    }
    return resultado == 1;
}
