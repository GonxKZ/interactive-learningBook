#include <stdio.h>

struct particula {
    int x; // posición
    int v; // velocidad
};

void mover(struct particula *p) {
    p->x = p->x + p->v;
}

int main(void) {
    struct particula p = {0, 3};
    for (int paso = 1; paso <= 3; paso++) {
        mover(&p);
        printf("paso %d: x = %d\n", paso, p.x);
    }
    return 0;
}
