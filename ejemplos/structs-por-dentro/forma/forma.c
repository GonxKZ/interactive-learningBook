#include <stdio.h>

enum clase { CIRCULO, CAJA };

struct forma {
    enum clase clase;
    union {
        double radio;
        struct { double ancho, alto; };
    };
};

static double area(struct forma f) {
    if (f.clase == CIRCULO) return 3.14159 * f.radio * f.radio;
    return f.ancho * f.alto;
}

int main(void) {
    struct forma rueda = {.clase = CIRCULO, .radio = 2};
    struct forma pared = {.clase = CAJA, .ancho = 3, .alto = 4};
    printf("cada una ocupa %zu bytes\n", sizeof(struct forma));
    printf("la rueda mide %.2f y la pared, %.2f\n", area(rueda),
           area(pared));

    pared.clase = CIRCULO;  // la etiqueta ya no dice la verdad
    printf("ahora la pared mide %.2f\n", area(pared));
}
