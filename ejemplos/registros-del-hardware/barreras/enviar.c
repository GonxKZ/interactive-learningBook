#include <stdint.h>

#define DMA1_CCR4 (*(volatile uint32_t *)0x40020044)

char trama[64];

void enviar(char letra) {
    trama[0] = letra;
    __asm__ volatile("dmb" : : : "memory");
    DMA1_CCR4 = 1;
}
