#include <stdio.h>

struct Ajustes { int ancho, alto; };

int main(void) {
    struct Ajustes a = {.alto = 1080, .ancho = 1920};
    int notas[5] = {[3] = 7, 9};
    printf("%d %d\n", a.ancho, a.alto);
    printf("%d %d %d %d %d\n", notas[0], notas[1], notas[2],
           notas[3], notas[4]);
}
