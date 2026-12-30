#include <stdio.h>

struct luces { char marca, a, b, c; };

void ver(struct luces l) { printf("%d %d %d %d\n", l.marca, l.a, l.b, l.c); }

void apagar(void *algo) {
    int *numero = (int *)algo;
    *numero = 0;
}

int main(void) {
    struct luces luces = {7, 1, 2, 3};
    ver(luces);
    apagar(&luces.marca);
    ver(luces);
}
