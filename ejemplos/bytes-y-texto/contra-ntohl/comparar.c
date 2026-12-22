#include <arpa/inet.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

uint32_t leer_de_la_red(const unsigned char b[4]);

int main(void) {
    unsigned distintos = 0;
    for (uint32_t i = 0; i < 1000000; i++) {
        uint32_t muestra = i * 2654435761u;
        unsigned char b[4];
        memcpy(b, &muestra, 4);
        if (leer_de_la_red(b) != ntohl(muestra)) distintos++;
    }
    printf("un millón de muestras, %u distintas\n", distintos);
}
