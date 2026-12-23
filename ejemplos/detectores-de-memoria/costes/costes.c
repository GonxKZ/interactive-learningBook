#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { CASILLAS = 1 << 16, VUELTAS = 1'000'000 };

static double milisegundos() {     // de procesador, no de reloj
    return clock() * 1e3 / CLOCKS_PER_SEC;
}

int main() {
    unsigned *tabla = malloc(CASILLAS * sizeof *tabla);
    for (unsigned i = 0; i < CASILLAS; i++)
        tabla[i] = i * 2'654'435'761u;

    double antes = milisegundos();
    unsigned x = 1;
    for (int i = 0; i < VUELTAS; i++)
        x = tabla[x % CASILLAS] + i;       // cada lectura dice cuál es la siguiente
    double en_cadena = milisegundos() - antes;

    antes = milisegundos();
    for (int i = 0; i < VUELTAS; i++)
        x += tabla[i % CASILLAS];          // ninguna espera a la anterior
    double seguidas = milisegundos() - antes;

    antes = milisegundos();
    for (int i = 0; i < VUELTAS; i++) {
        unsigned *volatile bloque = malloc(32);
        *bloque = i;
        x ^= *bloque;
        free(bloque);
    }
    double pedir = milisegundos() - antes;

    printf("%.3f %.3f %.3f\n", en_cadena, seguidas, pedir);
    free(tabla);
    return x == 42;
}
