#include <stdio.h>

static long probados;

/* hilos[] guarda la columna de cada hilo en la tabla de verdad, como un número de cuatro bits. */
static int buscar(int hilos[], int cuantos, int quedan, int meta) {
    if (quedan == 0) {
        probados++;
        return hilos[cuantos - 1] == meta;
    }
    int hallados = 0;
    for (int i = 0; i < cuantos; i++) {
        for (int j = i; j < cuantos; j++) {
            hilos[cuantos] = ~(hilos[i] & hilos[j]) & 0b1111;
            hallados += buscar(hilos, cuantos + 1, quedan - 1, meta);
        }
    }
    return hallados;
}

int main(void) {
    for (int puertas = 1; puertas <= 4; puertas++) {
        int hilos[8] = {0b0011, 0b0101}; /* las columnas de a y de b */
        probados = 0;
        int hallados = buscar(hilos, 2, puertas, 0b0110);
        printf("con %d NAND: %4ld circuitos, %d hacen la O exclusiva\n", puertas, probados, hallados);
    }
}
