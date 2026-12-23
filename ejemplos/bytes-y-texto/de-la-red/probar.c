#include <stdint.h>
#include <stdio.h>

uint32_t leer_de_la_red(const unsigned char b[4]);

int main(void) {
    unsigned char ancho[4] = {0x00, 0x00, 0x02, 0x80};
    unsigned char todos[4] = {0xff, 0xff, 0xff, 0xff};
    printf("%u\n", leer_de_la_red(ancho));
    printf("%u\n", leer_de_la_red(todos));
}
