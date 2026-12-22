#include <stdio.h>

union vista {
    float real;
    unsigned bits;
};

unsigned por_la_union(union vista *v) {
    v->bits = 1;
    v->real = 1.0f;
    return v->bits;
}

unsigned por_punteros(unsigned *bits, float *real) {
    *bits = 1;
    *real = 1.0f;
    return *bits;
}

int main(void) {
    union vista v;
    printf("por la unión:  %08x\n", por_la_union(&v));
    printf("por punteros:  %08x\n", por_punteros(&v.bits, &v.real));
}
