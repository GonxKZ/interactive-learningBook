#include <stdint.h>

#define USART1_SR (*(volatile uint32_t *)0x40013800)
#define RXNE      (1u << 5)

void esperar(void) {
    while ((USART1_SR & RXNE) == 0) {
    }
}
