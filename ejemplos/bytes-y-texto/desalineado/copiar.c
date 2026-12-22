#include <stdint.h>

uint32_t leer(const unsigned char *donde) {
    uint32_t numero;
    __builtin_memcpy(&numero, donde, 4);
    return numero;
}
