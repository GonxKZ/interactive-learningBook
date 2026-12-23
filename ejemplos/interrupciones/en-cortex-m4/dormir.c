#include "registros.h"
#include <stdbool.h>

static volatile uint8_t letra;
static volatile bool hay;

void USART1_IRQHandler(void) {
    letra = (uint8_t)USART1_DR;
    hay = true;
}

int main(void) {
    NVIC_ISER1 = 1u << (USART1 - 32); // el puerto serie ya está encendido y a su velocidad
    for (;;) {
        if (!hay) {
            __asm__ volatile("wfi"); // nada que hacer: a dormir hasta la próxima interrupción
        }
        if (hay) {
            hay = false;
            USART1_DR = letra ^ 0x20;
        }
    }
}
