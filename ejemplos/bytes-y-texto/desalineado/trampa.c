#include <stdint.h>
#include <stdio.h>

int main(void) {
    _Alignas(4) unsigned char paquete[8] = {0x07, 0x67, 0x45, 0x23, 0x01};
    uint32_t *numero = (uint32_t *)(paquete + 1);
    printf("%08x\n", *numero);
}
