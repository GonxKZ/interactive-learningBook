#include <stdio.h>

struct particula {
    int x, v;
};

int tres_pasos(void);

void mirar(const struct particula *p) {
    printf("está en %d\n", p->x);
}

int main(void) {
    tres_pasos();
}
