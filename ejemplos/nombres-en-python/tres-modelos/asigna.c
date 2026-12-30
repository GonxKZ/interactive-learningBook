#include <stdio.h>

struct particula { int x, v; };

int main(void) {
    // region: particula
    struct particula p = {0, 3};
    struct particula q = p;
    q.x = 9;
    printf("p.x = %d, q.x = %d\n", p.x, q.x);
    // endregion

    int n = 5;
    int m = n;
    m = 6;
    printf("n = %d, m = %d\n", n, m);
}
