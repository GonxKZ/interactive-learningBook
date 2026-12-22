#include <stdio.h>

struct particula {
    int x, v;
};

int main(void) {
    // region: recorrer
    struct particula caja[] = {{0, 3}, {10, 3}, {20, 0}};
    struct particula *fin = caja + 3;

    for (struct particula *p = caja; p != fin; p++)
        if (p->v == 0)
            printf("la %td está quieta en %d\n", p - caja, p->x);
    // endregion
}
