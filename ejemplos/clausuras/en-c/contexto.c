#include <stdio.h>
#include <stdlib.h>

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

struct llamada crea_contador(void) {
    struct contador *c = malloc(sizeof *c);
    if (c == nullptr) abort();
    c->n = 0;
    return (struct llamada){suma, c};
}

int main(void) {
    struct llamada a = crea_contador();
    struct llamada b = crea_contador();
    a.codigo(a.contexto);
    a.codigo(a.contexto);
    printf("a va por %d\n", a.codigo(a.contexto));
    printf("b va por %d\n", b.codigo(b.contexto));
    free(a.contexto);
}
