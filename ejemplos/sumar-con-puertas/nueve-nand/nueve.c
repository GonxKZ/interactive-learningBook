#include <stdio.h>

enum { SUMA = 0b01101001, ACARREO = 0b00010111 };

/* Cada hilo es su columna en la tabla de ocho filas.
   Los tres primeros son a, b y el acarreo que llega. */
static int hilos[16] = {0b00001111, 0b00110011, 0b01010101};
static int uno[16], otro[16];

/* ¿Se ha probado ya esta pareja de puertas en el orden contrario? */
static int probada(int cuantos, int i, int j) {
    int ultimo = cuantos - 1;
    if (ultimo < 3 || j == ultimo) return 0;
    return j < otro[ultimo] || (j == otro[ultimo] && i <= uno[ultimo]);
}

/* Pone las puertas que quedan. Devuelve cuántos circuitos valen. */
static int buscar(int cuantos, int quedan) {
    int faltan = 2;
    for (int i = 0; i < cuantos; i++)
        if (hilos[i] == SUMA || hilos[i] == ACARREO) faltan--;
    if (quedan == 0) return faltan == 0;
    if (faltan == 0 || faltan > quedan) return 0;

    int hallados = 0;
    for (int j = 0; j < cuantos; j++) {
        for (int i = 0; i <= j; i++) {
            if (probada(cuantos, i, j)) continue;
            int columna = ~(hilos[i] & hilos[j]) & 0b11111111;
            int repetida = 0;
            for (int k = 0; k < cuantos; k++)
                if (hilos[k] == columna) repetida = 1;
            if (repetida) continue;

            hilos[cuantos] = columna;
            uno[cuantos] = i;
            otro[cuantos] = j;
            hallados += buscar(cuantos + 1, quedan - 1);
        }
    }
    return hallados;
}

int main(void) {
    for (int puertas = 5; puertas <= 9; puertas++)
        printf("con %d NAND: %d circuitos\n", puertas, buscar(3, puertas));
}
