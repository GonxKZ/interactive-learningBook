#include <stdio.h>

struct punto { int x; int y; };
struct pixel { struct punto donde; int color; };

int por_el_principio(struct punto *a, struct pixel *b) {
    a->x = 1;
    b->donde.x = 2;
    return a->x;
}

int main(void) {
    struct pixel p = {{0, 0}, 7};
    printf("con el principio en común: %d\n", por_el_principio((struct punto *)&p, &p));
}
