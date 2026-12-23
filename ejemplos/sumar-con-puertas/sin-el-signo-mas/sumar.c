#include <stdint.h>
#include <stdio.h>

static int vueltas;

static uint64_t sumar(uint64_t a, uint64_t b) {
    vueltas = 0;
    while (b != 0) {
        uint64_t acarreos = (a & b) << 1;
        a = a ^ b;
        b = acarreos;
        vueltas++;
    }
    return a;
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
    uint64_t total = sumar(5, 3);
    printf("5 + 3 = %d en %d vueltas\n", (int)total, vueltas);
    sumar(UINT64_MAX, 1);
    printf("todo unos + 1: %d vueltas\n", vueltas);

    const int sumas = 10'000'000;
    long suma_de_vueltas = 0;
    int peor = 0;
    for (int i = 0; i < sumas; i++) {
        uint64_t a = otro_numero(), b = otro_numero();
        if (sumar(a, b) != a + b) return 1;
        suma_de_vueltas += vueltas;
        if (vueltas > peor) peor = vueltas;
    }
    printf("diez millones al azar: %.1f vueltas de media, %d la peor\n",
           (double)suma_de_vueltas / sumas, peor);
}
