#include <stdint.h>
#include <stdio.h>

static uint64_t sumar(uint64_t a, uint64_t b) {
    uint64_t genera = a & b;
    uint64_t propaga = a ^ b;
    for (int d = 1; d < 64; d *= 2) {
        genera |= propaga & (genera << d);
        propaga &= propaga << d;
    }
    return a ^ b ^ (genera << 1);
}

/* Un número de 64 bits distinto en cada llamada, sin orden aparente. */
static uint64_t otro_numero(void) {
    static uint64_t x = 1938;
    x ^= x << 13;
    x ^= x >> 7;
    x ^= x << 17;
    return x;
}

int main(void) {
    int vueltas = 0;
    for (int d = 1; d < 64; d *= 2) vueltas++;
    int mal = sumar(UINT64_MAX, 1) != 0;
    for (int i = 0; i < 10'000'000; i++) {
        uint64_t a = otro_numero(), b = otro_numero();
        if (sumar(a, b) != a + b) mal++;
    }
    printf("%d vueltas en cada suma, %d sumas mal hechas\n", vueltas, mal);
}
