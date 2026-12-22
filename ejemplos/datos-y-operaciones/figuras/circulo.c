#include "figura.h"

// region: circulo
static const double PI = 3.14159265358979;

static double area(const struct figura *f) {
    const struct circulo *c = (const struct circulo *)f;
    return PI * c->radio * c->radio;
}

static double perimetro(const struct figura *f) {
    const struct circulo *c = (const struct circulo *)f;
    return 2 * PI * c->radio;
}

static const struct operaciones OPERACIONES = {
    .nombre = "círculo", .area = area, .perimetro = perimetro,
};

struct circulo circulo(double radio) {
    return (struct circulo){.base = {&OPERACIONES}, .radio = radio};
}
// endregion
