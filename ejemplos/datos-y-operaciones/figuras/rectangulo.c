#include "figura.h"

static double area(const struct figura *f) {
    const struct rectangulo *r = (const struct rectangulo *)f;
    return r->ancho * r->alto;
}

static double perimetro(const struct figura *f) {
    const struct rectangulo *r = (const struct rectangulo *)f;
    return 2 * (r->ancho + r->alto);
}

static const struct operaciones OPERACIONES = {
    .nombre = "rectángulo", .area = area, .perimetro = perimetro,
};

struct rectangulo rectangulo(double ancho, double alto) {
    return (struct rectangulo){.base = {&OPERACIONES}, .ancho = ancho, .alto = alto};
}
