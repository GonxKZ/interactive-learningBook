#include <stdio.h>

struct rectangulo {
    double ancho;
    double alto;
};

static double area(struct rectangulo r) {
    return r.ancho * r.alto
}

int main(void) {
    struct rectangulo patio = {.ancho = 12.5, .altura = 8.0};
    printf("%.1f m²\n", area(patio));
    return 0;
}
