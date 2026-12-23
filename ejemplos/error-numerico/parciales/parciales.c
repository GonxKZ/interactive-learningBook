#include <stdio.h>

/* Suma diez millones de 0.1f repartidos por turno entre varias sumas parciales. */
float repartir(int cuantas) {
    float parcial[16] = {0};
    for (int i = 0; i < 10000000; i++) {
        parcial[i % cuantas] += 0.1f;
    }
    for (int mitad = cuantas / 2; mitad > 0; mitad /= 2) {
        for (int i = 0; i < mitad; i++) {
            parcial[i] += parcial[i + mitad];
        }
    }
    return parcial[0];
}

int main(void) {
    for (int cuantas = 1; cuantas <= 16; cuantas *= 2) {
        printf("%2d parciales: %.4f\n", cuantas, repartir(cuantas));
    }
}
