#include <stdio.h>

struct punto { int x; int y; };
struct pixel { int x; int y; };

int por_la_struct(struct punto *a, struct pixel *b) {
    a->x = 1;
    b->x = 2;
    return a->x;
}

int por_el_miembro(struct punto *a, struct pixel *b) {
    int *p = &a->x;
    int *q = &b->x;
    *p = 1;
    *q = 2;
    return *p;
}

int main(void) {
    struct punto o = {0, 0};
    printf("por la struct: %d\n", por_la_struct(&o, (struct pixel *)&o));
    printf("por el miembro: %d\n", por_el_miembro(&o, (struct pixel *)&o));
}
