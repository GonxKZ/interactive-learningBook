#include <stdint.h>
#include <stdio.h>

static uint64_t nand(uint64_t a, uint64_t b) { return ~(a & b); }

uint64_t distintos(uint64_t a, uint64_t b) {
    uint64_t medio = nand(a, b);
    return nand(nand(a, medio), nand(medio, b));
}

int main(void) {
    uint64_t a = 0x0123456789abcdef;
    uint64_t b = 0xffff0000ffff0000;
    printf("con cuatro NAND: %016lx\n", distintos(a, b));
    printf("con a ^ b:       %016lx\n", a ^ b);
}
