#include <stdio.h>

enum { ALTO = 5, ANCHO = 40, TONOS = 8 };

int main(void) {
    unsigned char imagen[ALTO][ANCHO];
    char paleta[TONOS] = {'.', ',', ':', '-', '=', '+', '*', '#'};

    for (int y = 0; y < ALTO; y++)
        for (int x = 0; x < ANCHO; x++)
            imagen[y][x] = (unsigned char)((x + 2 * y) % TONOS);

    for (int fotograma = 0; fotograma < 3; fotograma++) {
        printf("fotograma %d\n", fotograma);
        for (int y = 0; y < ALTO; y++) {
            for (int x = 0; x < ANCHO; x++)
                putchar(paleta[imagen[y][x]]);
            putchar('\n');
        }
        // region: girar
        // Cada tono pasa al puesto siguiente, y el último, al primero.
        char ultimo = paleta[TONOS - 1];
        for (int i = TONOS - 1; i > 0; i--) paleta[i] = paleta[i - 1];
        paleta[0] = ultimo;
        // endregion
    }
}
