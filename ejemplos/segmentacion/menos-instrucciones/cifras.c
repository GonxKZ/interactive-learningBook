#include <stdint.h>
#include <stdio.h>
#include <time.h>

// region: cifras
unsigned suma_de_cifras(uint64_t n) {
    unsigned suma = 0;
    while (n > 0) {
        suma += n % 10;
        n = n / 10;
    }
    return suma;
}
// endregion

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Suma las cifras de mil números de 19 cifras.
unsigned pasada(void) {
    unsigned total = 0;
    for (uint64_t i = 0; i < 1000; i++)
        total += suma_de_cifras(9000000000000000000u + i);
    return total;
}

int main(void) {
    double menor = 1e9;
    unsigned total = 0;
    for (int vez = 0; vez < 500; vez++) {
        double antes = nanosegundos();
        total = pasada();
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    printf("%.2f ns por cifra, total %u\n", menor / 19000, total);
}
