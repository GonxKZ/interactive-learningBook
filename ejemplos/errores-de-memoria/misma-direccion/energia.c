#include <stdio.h>
#include <stdlib.h>

struct particula {
    int id;
    double masa, v;
};

const struct particula *ultima;
double calculada;

double energia(const struct particula *p) {
    if (p == ultima)
        return calculada;           // es la de antes, no hay que repetir la cuenta
    ultima = p;
    calculada = p->masa * p->v * p->v / 2;
    return calculada;
}

struct particula *nace(int id, double masa, double v) {
    struct particula *p = malloc(sizeof *p);
    *p = (struct particula){.id = id, .masa = masa, .v = v};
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
