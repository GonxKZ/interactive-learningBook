#include <stdint.h>
#include <stdio.h>
#include <time.h>

/* Obliga al compilador a dejar la cuenta donde está.
   No añade ninguna instrucción. */
#define NO_LO_QUITES(x) __asm__ volatile("" : "+r"(x))

/* Suma b y lo resta cincuenta mil veces. Devuelve los nanosegundos. */
static double tanda(uint64_t a, uint64_t b) {
    struct timespec antes, despues;
    timespec_get(&antes, TIME_UTC);
    for (int i = 0; i < 50'000; i++) {
        a = a + b;
        NO_LO_QUITES(a);
        a = a - b;
        NO_LO_QUITES(a);
    }
    timespec_get(&despues, TIME_UTC);
    double segundos = (double)(despues.tv_sec - antes.tv_sec);
    return segundos * 1e9 + (double)(despues.tv_nsec - antes.tv_nsec);
}

int main(void) {
    double ninguno = 1e9, todos = 1e9;
    for (int i = 0; i < 20'000; i++) {
        double t = tanda(1, 2);
        if (t < ninguno) ninguno = t;
        t = tanda(UINT64_MAX, 1);
        if (t < todos) todos = t;
    }
    printf("la suma con 64 acarreos en fila tarda %.1f veces "
           "lo que la que no tiene ninguno\n", todos / ninguno);
}
