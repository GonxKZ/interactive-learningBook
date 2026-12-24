#include <stdio.h>

int main(void) {
    unsigned z = 1;
    float s = 0;
    double exacta = 0;
    for (int i = 0; i < 1 << 26; i++) {
        z = z * 1664525 + 1013904223;
        float numero = (z >> 8) * 0x1p-24f, antes = s;
        s += numero;
        exacta += numero;
        if (s == 0x1p24f && antes != s) printf("llega a %.0f en la vuelta %d\n", s, i);
    }
    printf("al final: %.0f, y la suma exacta es %.0f\n", s, exacta);
}
