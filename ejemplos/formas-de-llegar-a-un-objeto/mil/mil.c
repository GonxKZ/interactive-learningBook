#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

struct particula {
    int x, v;
};

struct caja {
    struct particula *datos;
    size_t cuantas, cabida;
};

// region: anadir
void anadir(struct caja *c, struct particula nueva) {
    if (c->cuantas == c->cabida) {
        size_t cabida = c->cabida * 2;
        struct particula *mayor = malloc(cabida * sizeof *mayor);
        for (size_t i = 0; i < c->cuantas; i++)
            mayor[i] = c->datos[i];
        free(c->datos);
        c->datos = mayor;
        c->cabida = cabida;
        printf("crece a %zu\n", cabida);
    }
    c->datos[c->cuantas++] = nueva;
}
// endregion

int main(void) {
    struct caja caja = {malloc(4 * sizeof(struct particula)), 0, 4};
    // region: contar
    uintptr_t direcciones[1000];
    for (int i = 0; i < 1000; i++) {
        anadir(&caja, (struct particula){i, 3});
        direcciones[i] = (uintptr_t)&caja.datos[i];
    }
    int buenas = 0;
    for (int i = 0; i < 1000; i++)
        buenas += direcciones[i] == (uintptr_t)&caja.datos[i];
    printf("siguen valiendo %d direcciones de 1000\n", buenas);
    // endregion
    free(caja.datos);
}
