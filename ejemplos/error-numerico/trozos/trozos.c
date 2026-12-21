#include <stdio.h>

/* Suma 1 + 1/2 + 1/3 + ... + 1/n en tantos trozos, como harían tantos hilos, y junta los resultados. */
float en_trozos(int n, int trozos) {
    float total = 0;
    for (int t = 0; t < trozos; t++) {
        float parcial = 0;
        for (int i = n / trozos * t; i < n / trozos * (t + 1); i++) parcial = parcial + 1.0f / (i + 1);
        total = total + parcial;
    }
    return total;
}

int main(void) {
    int n = 1 << 20;
    for (int trozos = 1; trozos <= 16; trozos = trozos * 2) {
        printf("%2d trozos: %.6f\n", trozos, en_trozos(n, trozos));
    }
    double fina = 0;
    for (int i = n; i > 0; i--) fina = fina + 1.0 / i;
    printf("en double: %.6f\n", fina);
}
