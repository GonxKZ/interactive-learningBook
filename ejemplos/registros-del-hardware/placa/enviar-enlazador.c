#include <stdint.h>

extern volatile uint32_t DMA1_CCR4, DMA1_CNDTR4, DMA1_CMAR4;

char trama[64] = "trama anterior, trama anterior, trama anterior, trama anterior,";

void enviar(void) {
    DMA1_CMAR4 = (uint32_t)(uintptr_t)trama;
    DMA1_CNDTR4 = sizeof trama;
    for (int i = 0; i < 64; i++) {
        trama[i] = '-';
    }
    DMA1_CCR4 = 1;
}
