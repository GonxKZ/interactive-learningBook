#include <stdint.h>
#include <stdio.h>

void doblar(uint32_t *numeros, int cuantos);

int main(void) {
    static _Alignas(16) unsigned char paquete[4001] = {0x07, 0x05};
    doblar((uint32_t *)(paquete + 1), 1000);
    printf("%d\n", paquete[1]);
}
