#include <stdint.h>
#include <stdio.h>

uint32_t area(uint16_t ancho, uint16_t alto) {
    return ancho * alto;
}

int main(void) {
    printf("%u\n", area(65535, 65535));
}
