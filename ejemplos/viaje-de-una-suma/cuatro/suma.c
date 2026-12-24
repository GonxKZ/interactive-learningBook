#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: suma
float suma(const float *x, int n) {
    float s = 0;
    for (int i = 0; i < n; i++)
        s += x[i];
    return s;
}
// endregion

int main(void) {
    int n = 1 << 24;
    float *x = malloc(n * sizeof(float));
    // region: lista
    unsigned z = 1;
    for (int i = 0; i < n; i++) {
        z = z * 1664525 + 1013904223;
        x[i] = (z >> 8) * 0x1p-24f;  // entre 0 y 1
    }
    // endregion

    float s = suma(x, n);
    unsigned bits;
    memcpy(&bits, &s, sizeof bits);
    printf("C        %-18.1f %08x\n", s, bits);
}
