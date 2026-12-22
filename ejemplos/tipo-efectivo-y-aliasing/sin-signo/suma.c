#include <stdio.h>

void quitar_signo(float *x) {
    unsigned *bits = (unsigned *)x;
    *bits = *bits & 0x7fffffff;
}

float suma_sin_signo(float *v, int n) {
    float total = 0.0f;
    for (int i = 0; i < n; i++) {
        quitar_signo(&v[i]);
        total += v[i];
    }
    return total;
}

int main(void) {
    float v[4] = {-1.0f, 2.0f, -3.0f, 4.0f};
    printf("%g\n", suma_sin_signo(v, 4));
}
