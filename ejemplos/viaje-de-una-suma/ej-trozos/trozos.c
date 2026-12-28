#include <stdio.h>
#include <stdlib.h>

static float x[1 << 24];

// region: trozo
// Lo que se equivoca un trozo que se suma en orden y empieza desde cero.
static double trozo(const float *x, int n, float *total) {
    float s = 0;
    double exacta = 0;
    for (int i = 0; i < n; i++) {
        s += x[i];
        exacta += x[i];
    }
    *total = s;
    return s - exacta;
}
// endregion

int main(void) {
    int n = 1 << 24;
    unsigned z = 1;
    double exacta = 0;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;
        exacta += x[i];
    }
    for (int cuantos = 1; cuantos <= 16; cuantos *= 2) {
        float s = 0, suyo;
        char cada[200] = "";
        for (int t = 0, van = 0; t < cuantos; t++) {
            double error = trozo(x + n / cuantos * t, n / cuantos, &suyo);
            if (cuantos == 4) van += sprintf(cada + van, "  %+.1f", error);
            s += suyo;
        }
        printf("en %2d: %+7.1f%s%s\n", cuantos, s - exacta, *cada ? "   cada uno:" : "", cada);
    }
}
