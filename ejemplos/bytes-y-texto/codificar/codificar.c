#include <stdint.h>
#include <stdio.h>

int codificar(uint32_t punto, unsigned char b[4]) {
    if (punto < 0x80) {
        b[0] = punto;
        return 1;
    }
    int cuantos = punto < 0x800 ? 2 : punto < 0x10000 ? 3 : 4;
    for (int i = cuantos - 1; i > 0; i--) {
        b[i] = 0x80 | (punto & 0x3f);
        punto = punto >> 6;
    }
    b[0] = (0xf0 << (4 - cuantos)) | punto;
    return cuantos;
}

int main(void) {
    uint32_t letras[] = {U'A', U'ñ', U'€', U'😀'};
    for (int i = 0; i < 4; i++) {
        unsigned char b[4];
        int cuantos = codificar(letras[i], b);
        printf("U+%04X:", letras[i]);
        for (int k = 0; k < cuantos; k++) {
            printf(" %02x", b[k]);
        }
        printf("\n");
    }
}
