#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

#define LECTURAS 8000000

static double ahora(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

/* Lee ocho bytes muchas veces en el mismo sitio y se queda con la mejor de cien pruebas. */
static double por_lectura(const unsigned char *donde) {
    double mejor = 1e9;
    for (int prueba = 0; prueba < 100; prueba++) {
        double antes = ahora();
#pragma GCC unroll 16
        for (int i = 0; i < LECTURAS / 16; i++) {
            uint64_t numero;
            memcpy(&numero, donde, 8);
            __asm__ volatile("" : : "r"(numero) : "memory");
        }
        double tardo = (ahora() - antes) / (LECTURAS / 16);
        if (tardo < mejor) mejor = tardo;
    }
    return mejor;
}

int main(void) {
    static _Alignas(64) unsigned char memoria[128];
    int lugares[] = {0, 1, 50, 56, 60};
    for (int i = 0; i < 5; i++) {
        double t = por_lectura(memoria + lugares[i]);
        printf("desde el byte %2d: %.2f ns\n", lugares[i], t);
    }
}
