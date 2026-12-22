#include <stdint.h>
#include <stdio.h>

static int sumas;

static uint64_t multiplicar(uint32_t a, uint32_t b) {
    uint64_t total = 0, fila = a;
    sumas = 0;
    while (b != 0) {
        if (b & 1) {
            total += fila;
            sumas++;
        }
        fila <<= 1;
        b >>= 1;
    }
    return total;
}

int main(void) {
    int mal = 0;
    for (uint32_t a = 0; a < 2000; a++)
        for (uint32_t b = 0; b < 2000; b++)
            if (multiplicar(a, b) != a * b) mal++;
    printf("pequeños, mal: %d de %d\n", mal, 2000 * 2000);
    mal = 0;
    for (uint32_t a = 0; a < 1000; a++)
        for (uint32_t b = 0; b < 1000; b++) {
            uint32_t x = UINT32_MAX - a, y = UINT32_MAX - b;
            if (multiplicar(x, y) != (uint64_t)x * y) mal++;
        }
    printf("grandes, mal: %d de %d\n", mal, 1000 * 1000);
    multiplicar(12'345, 1'024);
    printf("12345 por 1024: %d suma\n", sumas);
    multiplicar(12'345, UINT32_MAX);
    printf("12345 por el mayor uint32_t: %d sumas\n", sumas);
}
