#include <stdio.h>

enum { ALTO = 5, ANCHO = 16, NAVE_ALTO = 3, NAVE_ANCHO = 8 };
static const char nave[NAVE_ALTO][NAVE_ANCHO + 1] = {
    "..__....", "=[__]>>.", ".o..o..."};

static int mayor(int a, int b) { return a > b ? a : b; }
static int menor(int a, int b) { return a < b ? a : b; }

// region: pintar
// Pinta la parte de la nave que cae dentro de la pantalla.
static void pintar(char pantalla[ALTO][ANCHO + 1], int x0, int y0) {
    for (int y = mayor(0, -y0); y < menor(NAVE_ALTO, ALTO - y0); y++)
        for (int x = mayor(0, -x0); x < menor(NAVE_ANCHO, ANCHO - x0); x++)
            if (nave[y][x] != '.') pantalla[y0 + y][x0 + x] = nave[y][x];
}
// endregion

int main(void) {
    const int sitios[][2] = {{-4, 1}, {4, -1}, {12, 3}, {20, 1}};
    char pantallas[4][ALTO][ANCHO + 1];
    for (int k = 0; k < 4; k++) {
        for (int y = 0; y < ALTO; y++) {
            for (int x = 0; x < ANCHO; x++) pantallas[k][y][x] = '-';
            pantallas[k][y][ANCHO] = '\0';
        }
        pintar(pantallas[k], sitios[k][0], sitios[k][1]);
    }
    for (int y = 0; y < ALTO; y++)
        printf("%s %s %s %s\n", pantallas[0][y], pantallas[1][y],
               pantallas[2][y], pantallas[3][y]);
}
