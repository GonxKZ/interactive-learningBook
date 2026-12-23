#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { ANCHO = 320, ALTO = 200, LADO = 16, FOTOGRAMAS = 100 };
static unsigned char fondo[ALTO][ANCHO], ram[ALTO][ANCHO];
static unsigned char pantalla[ALTO][ANCHO];
static long copiados, distintos;
static int ultimo[ALTO][ANCHO];  // en qué fotograma se copió cada píxel

// Repone el fondo en el cuadrado de la esquina (x, y), o pinta encima.
static void cuadrado(int x, int y, int color) {
    for (int j = y; j < y + LADO; j++)
        for (int i = x; i < x + LADO; i++)
            ram[j][i] = color ? (unsigned char)color : fondo[j][i];
}

static void llevar(int x, int y, int ancho, int alto, int t) {
    for (int j = y; j < y + alto; j++) {
        memcpy(&pantalla[j][x], &ram[j][x], (size_t)ancho);
        for (int i = x; i < x + ancho; i++) {
            distintos += ultimo[j][i] != t;
            ultimo[j][i] = t;
        }
    }
    copiados += (long)ancho * alto;
}

int main(int argc, char *argv[]) {
    int cuantos = argc > 1 ? atoi(argv[1]) : 20;
    for (int y = 0; y < ALTO; y++)
        for (int x = 0; x < ANCHO; x++)
            fondo[y][x] = ram[y][x] = pantalla[y][x] = (x + y) % 16;

    // Todos avanzan dos píxeles hacia la derecha en cada fotograma.
    for (int t = 1; t <= FOTOGRAMAS; t++) {
        // region: fotograma
        for (int k = 0; k < cuantos; k++)
            cuadrado(k * 37 % 100 + 2 * t, k * 53 % 184, 0);
        for (int k = 0; k < cuantos; k++)
            cuadrado(k * 37 % 100 + 2 * t + 2, k * 53 % 184, 200);
        for (int k = 0; k < cuantos; k++)
            llevar(k * 37 % 100 + 2 * t, k * 53 % 184, LADO + 2, LADO, t);
        // endregion
        if (memcmp(ram, pantalla, sizeof ram) != 0) return 1;
    }
    printf("%3d sprites: %6ld bytes por fotograma, %5ld distintos\n",
           cuantos, copiados / FOTOGRAMAS, distintos / FOTOGRAMAS);
}
