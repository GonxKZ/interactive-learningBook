#include <stdio.h>
#include "color.h"

struct [[gnu::packed]] vertice { char marca; struct color color; };

int main(void) {
    struct vertice v = {'x', {{0.1f, 0.2f, 0.3f, 1.0f}}};
    printf("el vértice ocupa %zu bytes\n", sizeof v);
    fflush(stdout);
    struct color claro = aclarar(&v.color);
    printf("el rojo pasa de 0.1 a %.1f\n", claro.rgba[0]);
}
