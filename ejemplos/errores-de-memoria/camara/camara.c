#include <stdio.h>
#include <stdlib.h>

struct particula {
    int id;
    float x, y;
};

struct particula *vivas[4];
struct particula *seguida;

void nace(int hueco, int id, float x, float y) {
    struct particula *p = malloc(sizeof *p);
    p->id = id;
    p->x = x;
    p->y = y;
    vivas[hueco] = p;
}

void muere(int hueco) {
    free(vivas[hueco]);
    vivas[hueco] = nullptr;
}

void enfocar(void) {
    printf("sigo a la %d, en (%.0f, %.0f)\n", seguida->id, seguida->x, seguida->y);
}

int main(void) {
    nace(0, 7, 10, 20);
    seguida = vivas[0];
    enfocar();

    muere(0);
    nace(1, 8, 300, 400);
    enfocar();

    seguida->x = 0;
    printf("la 8 está en (%.0f, %.0f)\n", vivas[1]->x, vivas[1]->y);
}
