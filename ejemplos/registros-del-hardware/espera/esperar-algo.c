#include <stdint.h>

#define USART1_SR (*(uint32_t *)0x40013800)

void esperar_algo(void) {
    while (USART1_SR == 0) {
    }
}
