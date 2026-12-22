#include <stdio.h>
#include <stdlib.h>

// region: resta
static int por_valor(const void *a, const void *b) {
    const int *p = a, *q = b;
    return *p - *q;
}
// endregion

// region: main
int main(void) {
    int v[] = {2000000000, -2000000000, 5, 1};
    qsort(v, 4, sizeof v[0], por_valor);
    printf("%d %d %d %d\n", v[0], v[1], v[2], v[3]);
}
// endregion
