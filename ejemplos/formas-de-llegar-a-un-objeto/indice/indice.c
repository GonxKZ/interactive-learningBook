#include <stdio.h>
#include <stdlib.h>

struct particula {
    char nombre;
    int v;
};

struct caja {
    struct particula *datos;
    size_t cuantas, cabida;
};

void anadir(struct caja *c, struct particula nueva) {
    if (c->cuantas == c->cabida) {
        c->cabida *= 2;
        c->datos = realloc(c->datos, c->cabida * sizeof *c->datos);
    }
    c->datos[c->cuantas++] = nueva;
}

// region: quitar
void quitar(struct caja *c, size_t cual) {
    c->cuantas--;
    c->datos[cual] = c->datos[c->cuantas];
}
// endregion

void ensenar(struct caja c) {
    for (size_t i = 0; i < c.cuantas; i++)
        printf("%c va a %d\n", c.datos[i].nombre, c.datos[i].v);
}

int main(void) {
    struct caja caja = {malloc(2 * sizeof(struct particula)), 0, 2};
    // region: vigilar
    for (char nombre = 'a'; nombre <= 'd'; nombre++)
        anadir(&caja, (struct particula){nombre, 3});
    size_t vigilada = 3;

    quitar(&caja, 0);
    anadir(&caja, (struct particula){'e', 3});
    caja.datos[vigilada].v = 0;
    ensenar(caja);
    // endregion
    free(caja.datos);
}
