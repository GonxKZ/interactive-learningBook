#include <stdio.h>
#include <stdlib.h>

// region: particula
struct particula { int id; float x; float edad; };

static int por_x(const void *a, const void *b) {
    const struct particula *p = a, *q = b;
    return (p->x > q->x) - (p->x < q->x);
}

static int por_edad(const void *a, const void *b) {
    const struct particula *p = a, *q = b;
    return (p->edad > q->edad) - (p->edad < q->edad);
}
// endregion

static void imprimir(const char *orden, const struct particula *v, size_t n) {
    printf("%s:", orden);
    for (size_t i = 0; i < n; i++) printf(" %d", v[i].id);
    printf("\n");
}

// region: main
int main(void) {
    struct particula v[] = {{1, 0.75f, 2.0f}, {2, 0.25f, 9.0f}, {3, 0.5f, 0.5f}};
    size_t n = sizeof v / sizeof v[0];
    qsort(v, n, sizeof v[0], por_x);
    imprimir("por x", v, n);
    qsort(v, n, sizeof v[0], por_edad);
    imprimir("por edad", v, n);
}
// endregion
