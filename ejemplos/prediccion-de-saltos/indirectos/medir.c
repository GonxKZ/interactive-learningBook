#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

uint64_t aplica(const uint8_t *ordenes, int n); // en ordenes.c

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Órdenes nuevas en cada pasada, para que nadie se las aprenda de memoria.
void mide(const char *nombre, int funciones, int al_azar) {
    static uint8_t ordenes[N];
    static volatile uint64_t resultado;
    double menor = 1e12;
    for (int vez = 0; vez < 200; vez++) {
        for (int i = 0; i < N; i++)
            ordenes[i] = (al_azar ? rand() >> 8 : i) % funciones;
        double antes = nanosegundos();
        resultado = aplica(ordenes, N);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    (void)resultado;
    printf("%-20s %.2f ns por llamada\n", nombre, menor / N);
}

int main(void) {
    srand(1);
    mide("siempre la misma", 1, 0);
    mide("cuatro, por turnos", 4, 0);
    mide("dos, al azar", 2, 1);
    mide("cuatro, al azar", 4, 1);
}
