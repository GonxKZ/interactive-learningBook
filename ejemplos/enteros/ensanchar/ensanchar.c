#include <stdint.h>
#include <stdio.h>

int main(void) {
    int8_t con_signo = -5;
    uint8_t sin_signo = 251;
    printf("en 8 bits:  %02x y %02x\n", (uint8_t)con_signo, sin_signo);

    int32_t a = con_signo;
    int32_t b = sin_signo;
    printf("en 32 bits: %08x y %08x\n", (unsigned)a, (unsigned)b);
    printf("valen:      %d y %d\n", a, b);

    int32_t n = 300;
    printf("300 cortado a 8 bits: %d\n", (uint8_t)n);
}
