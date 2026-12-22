#include <stdio.h>

struct particula {
    int x;
    int v;
};

int main(void) {
    struct particula p = {0, 3};
    struct particula otra = p;
    otra.x = 100;
    printf("p.x = %d, otra.x = %d\n", p.x, otra.x);
    return 0;
}
