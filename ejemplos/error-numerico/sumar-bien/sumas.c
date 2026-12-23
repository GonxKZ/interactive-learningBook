#include <stdio.h>
#include <stdlib.h>

float ingenua(const float x[], int n) {
    float s = 0;
    for (int i = 0; i < n; i++) s = s + x[i];
    return s;
}

float parejas(const float x[], int n) {
    if (n == 1) return x[0];
    int mitad = n / 2;
    return parejas(x, mitad) + parejas(x + mitad, n - mitad);
}

float kahan(const float x[], int n) {
    float s = 0;                  /* la suma */
    float c = 0;                  /* lo que se perdió en la vuelta anterior, con el signo cambiado */
    for (int i = 0; i < n; i++) {
        float y = x[i] - c;
        float t = s + y;
        c = (t - s) - y;
        s = t;
    }
    return s;
}

int main(void) {
    int n = 10000000;
    float *x = malloc(n * sizeof *x);
    if (x == nullptr) return 1;
    double exacta = 0;
    for (int i = 0; i < n; i++) {
        x[i] = 0.1f;
        exacta = exacta + x[i];
    }
    printf("ingenua  %.4f\n", ingenua(x, n));
    printf("parejas  %.4f\n", parejas(x, n));
    printf("Kahan    %.4f\n", kahan(x, n));
    printf("double   %.4f\n", exacta);
    free(x);
}
