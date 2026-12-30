#include <stdio.h>

struct fraccion {
    int num;
    int den;
};

int _ZNK8Fraccion9numeradorEv(const struct fraccion *esta);
void _ZN8Fraccion7cambiarEi(struct fraccion *esta, int num);

int main(void) {
    struct fraccion f = {3, 4};
    _ZN8Fraccion7cambiarEi(&f, 7);
    printf("%d/%d\n", _ZNK8Fraccion9numeradorEv(&f), f.den);
}
