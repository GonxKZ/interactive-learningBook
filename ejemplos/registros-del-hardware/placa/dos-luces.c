#include "registros.h"

int main(void) {
    RCC_APB2ENR |= 1u << 4;
    GPIOC->CRH = 0x44444411;
    GPIOC->BSRR = 1u << 9;
    GPIOC->BSRR = 1u << 8 | 1u << (9 + 16);
}
