#include <stdio.h>

enum { ALTO = 6, ANCHO = 20, TRANSPARENTE = '.' };
typedef char Imagen[ALTO][ANCHO + 1];
typedef struct {
    int ancho, alto;
    const char *filas[4];
} Sprite;

static const Sprite arbol = {
    7, 4, {"..^^^..", ".^^^^^.", "^^^^^^^", "...I..."}};
static const Sprite nave = {8, 3, {"..__....", "=[__]>>.", ".o..o..."}};

static void limpiar(Imagen fondo) {
    for (int y = 0; y < ALTO; y++) {
        for (int x = 0; x < ANCHO; x++) fondo[y][x] = y < 5 ? ' ' : '~';
        fondo[y][ANCHO] = '\0';
    }
}

// region: pintar
static void pintar(Imagen fondo, Sprite s, int x0, int y0, bool todo) {
    for (int y = 0; y < s.alto; y++)
        for (int x = 0; x < s.ancho; x++) {
            char color = s.filas[y][x];
            if (todo || color != TRANSPARENTE)
                fondo[y0 + y][x0 + x] = color;
        }
}
// endregion

int main(void) {
    Imagen a, b, c;
    limpiar(a);
    limpiar(b);
    limpiar(c);
    pintar(a, arbol, 3, 1, true);
    pintar(a, nave, 7, 2, true);
    pintar(b, arbol, 3, 1, false);
    pintar(b, nave, 7, 2, false);
    pintar(c, nave, 7, 2, false);
    pintar(c, arbol, 3, 1, false);
    for (int y = 0; y < ALTO; y++)
        printf("%s | %s | %s\n", a[y], b[y], c[y]);
}
