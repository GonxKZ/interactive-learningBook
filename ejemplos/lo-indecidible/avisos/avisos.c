#include <stdio.h>

// region: abrigo
// Capas de abrigo para una temperatura.
int abrigo(int grados) {
    int capas;
    if (grados < 15) {
        capas = 2;
    }
    if (grados < 15) {
        return capas;
    }
    return 0;
}
// endregion

// region: litros
// Litros que da una fuente en las 24 horas del día.
int litros(int por_hora) {
    int horas[24];
    for (int h = 1; h < 24; h++) {
        horas[h] = por_hora;
    }
    int suma = 0;
    for (int h = 0; h < 24; h++) {
        suma = suma + horas[h];
    }
    return suma;
}
// endregion

int main(void) {
    printf("abrigo(8) = %d\n", abrigo(8));
    printf("litros(5) = %d\n", litros(5));
    return 0;
}
