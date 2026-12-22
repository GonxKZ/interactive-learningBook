#include <stdio.h>
#include <stdlib.h>

struct persona {
    const char *nombre;
    int cuenta;                 // cuántos punteros llegan hasta aquí
    struct persona *amiga;
};

struct persona *crear(const char *nombre) {
    struct persona *p = malloc(sizeof *p);
    *p = (struct persona){.nombre = nombre, .cuenta = 1};
    return p;
}

void presentar(struct persona *a, struct persona *b) {
    a->amiga = b;
    b->cuenta++;
}

void soltar(struct persona *p) {
    if (p == nullptr)
        return;
    p->cuenta--;
    printf("a %s llegan %d\n", p->nombre, p->cuenta);
    if (p->cuenta == 0) {
        soltar(p->amiga);
        free(p);
    }
}

int main(void) {
    struct persona *ana = crear("Ana");
    struct persona *eva = crear("Eva");
    presentar(ana, eva);
    presentar(eva, ana);
    soltar(ana);
    soltar(eva);
}
