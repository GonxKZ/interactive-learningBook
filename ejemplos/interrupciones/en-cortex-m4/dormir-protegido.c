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
        __asm__ volatile("cpsid i" : : : "memory"); // nadie entra entre mirar y dormir
        if (!hay) {
            __asm__ volatile("wfi"); // la petición lo despierta aunque la puerta esté cerrada
        }
        __asm__ volatile("cpsie i" : : : "memory"); // y ahora entra
        if (hay) {
            hay = false;
            USART1_DR = letra ^ 0x20;
        }
    }
}
