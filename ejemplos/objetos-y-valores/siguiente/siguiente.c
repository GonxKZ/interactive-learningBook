#include <stdint.h>
#include <stdio.h>
#include <string.h>

// region: siguiente
static float siguiente(float f) {
    uint32_t bits;
    memcpy(&bits, &f, sizeof bits);
    bits = bits + 1;
    memcpy(&f, &bits, sizeof f);
    return f;
}
// endregion

int main(void) {
    float desde[] = {1.0f, 1000.0f, 16777216.0f, 0.0f};
    for (int i = 0; i < 4; i++) {
        float f = desde[i];
        printf("detrás de %.9g va %.9g\n", f, siguiente(f));
    }
}
