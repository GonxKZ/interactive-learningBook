#include <stdio.h>

unsigned huella(const float *estado, int n) {
    const unsigned *bits = (const unsigned *)estado;
    unsigned h = 0;
    for (int i = 0; i < n; i++)
        h = h * 31 + bits[i];
    return h;
}

int main(void) {
    float x[4] = {0.0f, 0.5f, 1.0f, 1.5f};
    printf("antes:   %08x\n", huella(x, 4));
    x[3] = 2.0f;
    printf("después: %08x\n", huella(x, 4));
}
