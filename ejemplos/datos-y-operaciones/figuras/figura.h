#pragma once
#include <stddef.h>

// region: tabla
struct figura;

struct operaciones {
    const char *nombre;
    double (*area)(const struct figura *);
    double (*perimetro)(const struct figura *);
};
// endregion

// region: figura
struct figura {
    const struct operaciones *ops;
};
// endregion

// region: circulo
struct circulo {
    struct figura base;
    double radio;
};
// endregion

struct rectangulo {
    struct figura base;
    double ancho, alto;
};

struct circulo circulo(double radio);
struct rectangulo rectangulo(double ancho, double alto);

void informar(const struct figura *const *v, size_t n);
