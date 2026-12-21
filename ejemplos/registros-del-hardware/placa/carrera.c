#include "placa.h"
#include "registros.h"

static void otro(void) {
    GPIOC->ODR |= 1u << 9;
}

int main(void) {
    RCC_APB2ENR |= 1u << 4;
    GPIOC->CRH = 0x44444411;
    placa_se_cuela_tras_leer(&GPIOC->ODR, otro);
    // region: principal
    GPIOC->ODR |= 1u << 8;
    // endregion
}
