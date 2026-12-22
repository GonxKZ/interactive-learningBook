#include <stdio.h>

void mostrar(const float *estado, int n);   // está en otro archivo

unsigned huella(const float *estado, int n) {
    const unsigned *bits = (const unsigned *)estado;
    unsigned h = 0;
    for (int i = 0; i < n; i++)
        h = h * 31 + bits[i];
    return h;
}

int main(void) {
    float x[4] = {0.0f, 0.5f, 1.0f, 1.5f};
    mostrar(x, 4);
    printf("antes:   %08x\n", huella(x, 4));
    x[3] = 2.0f;
    mostrar(x, 4);
    printf("después: %08x\n", huella(x, 4));
}
