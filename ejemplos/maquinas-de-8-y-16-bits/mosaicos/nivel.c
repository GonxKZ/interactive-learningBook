#include <stdio.h>

enum { FILAS = 4, LARGO = 20, TESELAS = 4, VISIBLE = 40 };

// region: datos
// Una tesela mide cuatro casillas de ancho y dos de alto.
static const char *dibujo[TESELAS][2] = {
    {"    ", "    "},      // 0: cielo
    {" .-.", "(___"},      // 1: nube
    {"_|__", "__|_"},      // 2: ladrillo
    {"^^^^", ":.:."},      // 3: hierba
};

static const unsigned char mapa[FILAS][LARGO] = {
    {0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0},
    {0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 2, 2},
    {0, 0, 2, 0, 0, 0, 0, 0, 2, 2, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0},
    {3, 3, 3, 3, 3, 3, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 3, 3},
};
// endregion

// region: ventana
static void ventana(int origen) {
    printf("desde la columna %d\n", origen);
    for (int y = 0; y < FILAS * 2; y++) {
        for (int x = origen; x < origen + VISIBLE; x++)
            putchar(dibujo[mapa[y / 2][x / 4]][y % 2][x % 4]);
        puts("|");
    }
}
// endregion

int main(void) {
    ventana(0);
    ventana(6);
    printf("mapa: %zu bytes. teselas: %d. nivel dibujado: %d\n",
           sizeof mapa, TESELAS * 4 * 2, LARGO * 4 * FILAS * 2);
}
