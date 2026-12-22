#include <stdio.h>

// region: tabla
struct canal;

struct operaciones {
    int (*leer)(struct canal *);
    int (*escribir)(struct canal *, int dato);
};

struct canal {
    const struct operaciones *ops;
    int ultimo;
};

static int leer_teclado(struct canal *c) { return c->ultimo; }

static const struct operaciones TECLADO = {.leer = leer_teclado};
// endregion

// region: prudente
static int escribir(struct canal *c, int dato) {
    if (c->ops->escribir == nullptr) return -1;
    return c->ops->escribir(c, dato);
}
// endregion

int main(void) {
    struct canal teclado = {&TECLADO, 'a'};
    fprintf(stderr, "leer: %c\n", teclado.ops->leer(&teclado));
    fprintf(stderr, "escribir: %d\n", escribir(&teclado, 'b'));
}
