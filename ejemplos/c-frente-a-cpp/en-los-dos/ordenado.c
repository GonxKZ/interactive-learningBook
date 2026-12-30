#include <stdio.h>

struct punto { int x, y; };

int uno(void) { puts("uno"); return 1; }
int dos(void) { puts("dos"); return 2; }

int main(void) {
    struct punto p = {.x = uno(), .y = dos()};
    printf("x es %d, e y es %d\n", p.x, p.y);
}
