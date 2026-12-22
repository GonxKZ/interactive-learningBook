#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint8_t a = 200;
    uint8_t b = 100;
    printf("%d\n", (a + b) / 2);

    unsigned c = 3000000000u;
    unsigned d = 2000000000u;
    printf("%u\n", (c + d) / 2);
    printf("%u\n", d + (c - d) / 2);
}
