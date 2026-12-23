#include <stdint.h>

uint32_t *volatile dato_mal = (uint32_t *)0x40013804;
volatile uint32_t *dato_bien = (volatile uint32_t *)0x40013804;

void tirar_mal(void) {
    *dato_mal;
}

void tirar_bien(void) {
    *dato_bien;
}
