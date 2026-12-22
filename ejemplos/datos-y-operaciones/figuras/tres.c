#include "figura.h"

// region: triangulo
struct triangulo {
    struct figura base;
    double cateto1, cateto2, hipotenusa;
};

static double area(const struct figura *f) {
    const struct triangulo *t = (const struct triangulo *)f;
    return t->cateto1 * t->cateto2 / 2;
}

static double perimetro(const struct figura *f) {
    const struct triangulo *t = (const struct triangulo *)f;
    return t->cateto1 + t->cateto2 + t->hipotenusa;
}

static const struct operaciones OPERACIONES = {
    .nombre = "triángulo", .area = area, .perimetro = perimetro,
};
// endregion

int main(void) {
    struct circulo c = circulo(1.0);
    struct triangulo t = {.base = {&OPERACIONES}, .cateto1 = 3, .cateto2 = 4, .hipotenusa = 5};
    const struct figura *todas[] = {&t.base, &c.base};
    informar(todas, 2);
}
