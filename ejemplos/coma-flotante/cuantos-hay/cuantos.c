#include <stdint.h>
#include <stdio.h>
#include <string.h>

uint32_t patron(float x) {
    uint32_t bits;
    memcpy(&bits, &x, sizeof bits);
    return bits;
}

int main(void) {
    printf("de 1 a 2 hay %u pasos\n", patron(2.0f) - patron(1.0f));
    printf("de 1000000 a 2000000 hay %u pasos\n", patron(2000000.0f) - patron(1000000.0f));
    printf("de 0 a 1 hay %u pasos\n", patron(1.0f) - patron(0.0f));
}
