#include <stdio.h>

// region: tipos
struct figura { const struct operaciones *ops; };
struct operaciones { double (*area)(const struct figura *); };
struct circulo { struct figura base; double radio; };
struct rectangulo { struct figura base; double ancho, alto; };
// endregion

static double area_rectangulo(const struct figura *f) {
    const struct rectangulo *r = (const struct rectangulo *)f;
    return r->ancho * r->alto;
}

static const struct operaciones RECTANGULO = {area_rectangulo};

// region: main
int main(void) {
    struct circulo c = {.base = {&RECTANGULO}, .radio = 1.0};
    printf("área %f\n", c.base.ops->area(&c.base));
}
// endregion
