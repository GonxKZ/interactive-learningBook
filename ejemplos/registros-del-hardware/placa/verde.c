#include "registros.h"
#include "placa.h"

#define USART1_SR (*(volatile uint32_t *)0x40013800)
#define USART1_DR (*(volatile uint32_t *)0x40013804)
#define RXNE      (1u << 5)

int main(void) {
    placa_llega_un_byte_en(100, 'V');
    RCC_APB2ENR |= 1u << 4;
    GPIOC->CRH = 0x44444411;
    // region: recibir
    while ((USART1_SR & RXNE) == 0) {
    }
    if (USART1_DR == 'V') {
        GPIOC->BSRR = 1u << 9;
    }
    // endregion
}
