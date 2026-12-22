#include <stdio.h>
#include <stdlib.h>

struct particula {
    int id;
    unsigned generacion;
    double masa, v;
};

const struct particula *ultima;
unsigned generacion_vista;
double calculada;

double energia(const struct particula *p) {
    if (p == ultima && p->generacion == generacion_vista)
        return calculada;           // es la de antes, no hay que repetir la cuenta
    ultima = p;
    generacion_vista = p->generacion;
    calculada = p->masa * p->v * p->v / 2;
    return calculada;
}

unsigned nacidas;

struct particula *nace(int id, double masa, double v) {
    struct particula *p = malloc(sizeof *p);
    *p = (struct particula){.id = id, .generacion = ++nacidas, .masa = masa, .v = v};
    return p;
}

int main(void) {
    struct particula *a = nace(7, 2, 3);
    printf("la %d tiene %.0f J\n", a->id, energia(a));
    free(a);

    struct particula *b = nace(8, 2, 10);
    printf("la %d tiene %.0f J\n", b->id, energia(b));
    free(b);
}
