#include <stdint.h>

#define GPIOC_IDR (*(const volatile uint32_t *)0x40011008)

void encender(void) {
    GPIOC_IDR = 1u << 8;
}
