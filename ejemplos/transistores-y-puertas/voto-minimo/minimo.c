#include <stdio.h>

static long probados;

static int buscar(int hilos[], int cuantos, int quedan, int meta) {
    if (quedan == 0) {
        probados++;
        return hilos[cuantos - 1] == meta;
    }
    int hallados = 0;
    for (int i = 0; i < cuantos; i++) {
        for (int j = i; j < cuantos; j++) {
            hilos[cuantos] = ~(hilos[i] & hilos[j]) & 0b11111111;
            hallados += buscar(hilos, cuantos + 1, quedan - 1, meta);
        }
    }
    return hallados;
}

int main(void) {
    for (int puertas = 1; puertas <= 6; puertas++) {
        int hilos[12] = {0b00001111, 0b00110011, 0b01010101}; /* las columnas de a, b y c */
        probados = 0;
        int hallados = buscar(hilos, 3, puertas, 0b00010111);
        printf("con %d NAND: %8ld circuitos, %3d cuentan bien el voto\n", puertas, probados, hallados);
    }
}
