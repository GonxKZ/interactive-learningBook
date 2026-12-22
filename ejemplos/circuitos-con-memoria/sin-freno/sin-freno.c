#include <stdio.h>

int main(void) {
    unsigned a = 0, b = 1, acarreos = 0;
    for (int paso = 0; paso < 16; paso++) {
        printf("%u ", a);
        unsigned suma = a ^ b ^ acarreos;
        unsigned mayoria = (a & b) | (a & acarreos) | (b & acarreos);
        acarreos = (mayoria << 1) & 15u;
        a = suma & 15u;
    }
    printf("\n");
    return 0;
}
