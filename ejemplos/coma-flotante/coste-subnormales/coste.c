#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <pmmintrin.h>
#include <xmmintrin.h>

#define VUELTAS 10000000

/* Cada producto necesita el anterior, así que ninguno se puede adelantar. */
double encadenar(double x, double factor) {
    for (int i = 0; i < VUELTAS; i++) x = x * factor;
    return x;
}

double nanosegundos(double x, double factor) {
    struct timespec antes, despues;
    timespec_get(&antes, TIME_MONOTONIC);
    volatile double final = encadenar(x, factor);
    timespec_get(&despues, TIME_MONOTONIC);
    (void)final;
    double total = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
    return total / VUELTAS;
}

/* La vez más rápida de cincuenta: las demás se cruzaron con otro programa. */
double mejor(double x, double factor) {
    double menor = nanosegundos(x, factor);
    for (int i = 1; i < 50; i++) {
        double esta = nanosegundos(x, factor);
        if (esta < menor) menor = esta;
    }
    return menor;
}

int main(int argc, char *argv[]) {
    double uno = argc > 1 ? atof(argv[1]) : 1;
    printf("normal: %.2f ns por producto\n", mejor(1.5, uno));
    printf("subnormal: %.2f ns por producto\n", mejor(1e-310, uno));
    _MM_SET_FLUSH_ZERO_MODE(_MM_FLUSH_ZERO_ON);
    _MM_SET_DENORMALS_ZERO_MODE(_MM_DENORMALS_ZERO_ON);
    printf("subnormal con FTZ y DAZ: %.2f ns por producto\n", mejor(1e-310, uno));
}
