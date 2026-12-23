#include <stdint.h>
#include <stdio.h>

int traduce(uint32_t base, uint32_t limite, uint32_t virtual, uint32_t cuantos, uint32_t *fisica) {
    if (cuantos > limite || virtual > limite - cuantos) return 0;
    *fisica = base + virtual;
    return 1;
}

void prueba(uint32_t virtual, uint32_t cuantos) {
    uint32_t fisica = 0;
    if (traduce(32768, 16384, virtual, cuantos, &fisica))
        printf("%u, %u bytes: va a la %u\n", virtual, cuantos, fisica);
    else
        printf("%u, %u bytes: no\n", virtual, cuantos);
}

int main(void) {
    prueba(100, 4);
    prueba(16380, 4);
    prueba(16381, 4);
    prueba(4294967294u, 4);
    return 0;
}
