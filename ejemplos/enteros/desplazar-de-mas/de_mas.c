#include <stdio.h>

int main(void) {
    int k = 32;
    volatile int leida = 32;
    printf("%u\n", 1u << k);
    printf("%u\n", 1u << leida);
}
