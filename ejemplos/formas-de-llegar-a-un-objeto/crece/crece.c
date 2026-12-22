#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct particula {
    int x, v;
};

// region: caja
struct caja {
    struct particula *datos;
    size_t cuantas, cabida;
};

void anadir(struct caja *c, struct particula nueva) {
    if (c->cuantas == c->cabida) {
        c->cabida *= 2;
        struct particula *mayor = malloc(c->cabida * sizeof *mayor);
        memcpy(mayor, c->datos, c->cuantas * sizeof *mayor);
        free(c->datos);
        c->datos = mayor;
    }
    c->datos[c->cuantas++] = nueva;
}
// endregion

void frenar(struct particula *p) {
    p->v = 0;
}

int main(void) {
    struct caja caja = {malloc(4 * sizeof(struct particula)), 0, 4};
    for (int i = 0; i < 4; i++)
        anadir(&caja, (struct particula){10 * i, 3});

    // region: vigilar
    struct particula *vigilada = &caja.datos[2];
    anadir(&caja, (struct particula){40, 3});
    frenar(vigilada);
    printf("la partícula 2 va a %d\n", caja.datos[2].v);
    // endregion
    free(caja.datos);
}
