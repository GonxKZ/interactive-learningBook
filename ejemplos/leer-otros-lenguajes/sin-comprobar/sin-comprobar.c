#include <stdio.h>

struct particula {
    int x;
    int v;
};

struct particula *buscar(struct particula caja[], int n, int x) {
    for (int i = 0; i < n; i++) {
        if (caja[i].x == x) {
            return &caja[i];
        }
    }
    return nullptr;
}

int main(void) {
    struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}};
    int casillas[] = {3, 5};
    for (int i = 0; i < 2; i++) {
        struct particula *p = buscar(caja, 3, casillas[i]);
        fprintf(stderr, "en la casilla %d: v = %d\n", casillas[i], p->v);
    }
    return 0;
}
