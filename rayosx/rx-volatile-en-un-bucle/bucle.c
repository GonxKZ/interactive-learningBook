#include <stdint.h>

void esperar_sin(uint32_t *memoria) {
    while ((*memoria & 32) == 0) {
    }
}

void esperar_con(volatile uint32_t *registro) {
    while ((*registro & 32) == 0) {
    }
}
