#include <stdio.h>

int main(void) {
    unsigned z = 1;
    float s = 0;
    for (int i = 0; i < 1 << 24; i++) {
        z = z * 1664525 + 1013904223;
        s += (z >> 8) * 0x1p-24f;
    }
    // region: escribe
    printf("%.1f\n", s);
    // endregion
}
