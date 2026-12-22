#include <stdio.h>

int main(void) {
    unsigned p = 0b110100100;
    printf("al empezar        %09b\n", p);
    printf("¿bit 7?           %u\n", (p >> 7) & 1u);

    p |= 1u << 6;
    printf("enciende el 6     %09b\n", p);
    p &= ~(1u << 2);
    printf("apaga el 2        %09b\n", p);
    p ^= 1u << 7;
    printf("cambia el 7       %09b\n", p);
}
