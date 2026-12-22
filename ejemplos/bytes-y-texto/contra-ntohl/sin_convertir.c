#include <stdint.h>
#include <stdio.h>

uint32_t leer_de_la_red(const unsigned char b[4]) {
    return b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3];
}

int main(void) {
    unsigned char b[4] = {0x80, 0x00, 0x00, 0x01};
    printf("%u\n", leer_de_la_red(b));
}
