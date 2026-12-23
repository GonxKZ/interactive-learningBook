// Ciudades en un cuadrado de cien por cien, con las distancias en línea
// recta redondeadas hacia arriba. Así ningún rodeo es más corto que ir
// directo.
#include <math.h>
#include <stdint.h>

#define MAXIMO 20
#define INFINITO 1000000

static int n, d[MAXIMO][MAXIMO];
static uint32_t semilla;

static int al_azar(int hasta) {
    semilla = semilla * 1103515245 + 12345;
    return (semilla >> 16 & 32767) % hasta;
}

static void mapa(int cuantas, uint32_t cual) {
    double x[MAXIMO], y[MAXIMO];
    n = cuantas;
    semilla = cual;
    for (int i = 0; i < n; i++) {
        x[i] = al_azar(1000) / 10.0;
        y[i] = al_azar(1000) / 10.0;
        for (int j = 0; j <= i; j++)
            d[i][j] = d[j][i] = (int)ceil(hypot(x[i] - x[j], y[i] - y[j]));
    }
}
