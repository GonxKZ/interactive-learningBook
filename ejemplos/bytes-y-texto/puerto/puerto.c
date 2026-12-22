#include <arpa/inet.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

void enviar(uint16_t puerto) {
    unsigned char paquete[2];
    memcpy(paquete, &puerto, 2);
    printf("viajan %02x %02x, ", paquete[0], paquete[1]);
    printf("y quien los recibe lee el puerto %d\n", paquete[0] * 256 + paquete[1]);
}

int main(void) {
    enviar(80);
    enviar(htons(80));
}
