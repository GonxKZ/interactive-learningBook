#include <stdint.h>

#define DMA1_CCR4   (*(volatile uint32_t *)0x40020044) // un 1 lo arranca
#define DMA1_CNDTR4 (*(volatile uint32_t *)0x40020048) // cuántos bytes
#define DMA1_CMAR4  (*(volatile uint32_t *)0x40020050) // desde dónde

char trama[64] = "trama anterior, trama anterior, trama anterior, trama anterior,";

void enviar(void) {
    DMA1_CMAR4 = (uint32_t)(uintptr_t)trama;
    DMA1_CNDTR4 = sizeof trama;
    for (int i = 0; i < 64; i++) {
        trama[i] = '-';
    }
    __asm__ volatile("" : : : "memory");
    DMA1_CCR4 = 1;
}
