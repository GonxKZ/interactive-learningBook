#include <stdio.h>

// region: precios
// Nanosegundos que se tarda en leer de la memoria de vídeo, en escribir
// en ella y en hacer un OUT, en las mejores tarjetas que midió Abrash.
enum { LEER = 1000, ESCRIBIR = 300, OUT = 800 };
enum { FOTOGRAMA = 1000000000 / 60, PIXELES = 320 * 240 };
// endregion

static void contar(const char *que, long ns) {
    printf("%s %6.2f ms  %4ld %%\n", que, (double)ns / 1e6,
           ns * 100 / FOTOGRAMA);
}

int main(void) {
    contar("un color, píxel a píxel     ", PIXELES * ESCRIBIR);
    contar("un color, de dos en dos      ", PIXELES / 2 * ESCRIBIR);
    contar("un color, de cuatro en cuatro", PIXELES / 4 * ESCRIBIR);
    contar("el fondo, con los latches   ",
           PIXELES / 4 * (long)(LEER + ESCRIBIR));

    // Una cometa mide 16 filas de 10 píxeles, que tocan como mucho cuatro
    // grupos de cuatro. Se borra con el fondo y se pinta en otro sitio.
    const long grupos = 16 * 4;
    const long borrar = grupos * (LEER + ESCRIBIR);
    const long pintar = grupos * (LEER + ESCRIBIR + OUT);
    contar("veinte cometas              ", 20 * (borrar + pintar));
}
