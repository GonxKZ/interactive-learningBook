#include <stdio.h>

struct particula {
    int x;
    int v;
};

int main(void) {
    struct particula caja[2] = {{0, 3}, {7, -1}};

    printf("caja       en %p, %2zu bytes\n",
           (void *)&caja, sizeof caja);
    printf("caja[0]    en %p, %2zu bytes\n",
           (void *)&caja[0], sizeof caja[0]);
    printf("caja[0].x  en %p, %2zu bytes\n",
           (void *)&caja[0].x, sizeof caja[0].x);
    printf("caja[0].v  en %p, %2zu bytes\n",
           (void *)&caja[0].v, sizeof caja[0].v);
    printf("caja[1]    en %p, %2zu bytes\n",
           (void *)&caja[1], sizeof caja[1]);
}
