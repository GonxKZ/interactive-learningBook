#include "registros.h"

int main(void) {
    GPIOC->CRH = 0x44444411;
    GPIOC->BSRR = 1u << 8;
}
