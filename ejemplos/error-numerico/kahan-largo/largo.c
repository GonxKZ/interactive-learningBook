#include <stdio.h>

int main(void) {
    long n = 3000000000;
    float s = 0, c = 0;
    for (long i = 0; i < n; i++) {
        float y = 0.1f - c;
        float t = s + y;
        c = (t - s) - y;
        s = t;
    }
    double exacta = n * (double)0.1f;
    printf("Kahan           %.2f\n", s);
    printf("exacta          %.2f\n", exacta);
    printf("se ha apartado  %.2f\n", exacta - s);
    printf("2u por la suma  %.2f\n", 2 * 0x1p-24 * exacta);
}
