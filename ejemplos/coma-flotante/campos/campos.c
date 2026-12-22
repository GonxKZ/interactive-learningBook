#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    float x = 6.5f;
    uint32_t bits;
    memcpy(&bits, &x, sizeof bits);

    uint32_t signo = bits >> 31;
    uint32_t exponente = (bits >> 23) & 0xff;
    uint32_t fraccion = bits & 0x7fffff;
    printf("%f se guarda como %08x\n", x, bits);
    printf("signo %u, exponente %u, fraccion %u\n", signo, exponente, fraccion);

    double significando = 1 + fraccion / 8388608.0;
    double valor = significando;
    for (uint32_t e = 127; e < exponente; e++) valor = valor * 2;
    printf("%f doblado %u veces es %f\n", significando, exponente - 127, valor);
}
