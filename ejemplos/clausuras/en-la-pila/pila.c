#include <stdio.h>

struct contador {
    int n;
};

int suma(void *contexto) {
    struct contador *c = contexto;
    c->n = c->n + 1;
    return c->n;
}

struct llamada {
    int (*codigo)(void *);
    void *contexto;
};

// region: crea
struct llamada crea_contador(int desde) {
    struct contador c = {desde};
    struct llamada f = {suma, &c};
    return f;
}

int main(void) {
    struct llamada a = crea_contador(3);
    printf("a da %d\n", a.codigo(a.contexto));
    struct llamada b = crea_contador(70);
    printf("después de crear b, a da %d\n", a.codigo(a.contexto));
    printf("b da %d\n", b.codigo(b.contexto));
}
// endregion
