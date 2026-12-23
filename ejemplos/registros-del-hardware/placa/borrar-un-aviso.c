#include "placa.h"
#include "registros.h"

int main(void) {
    placa_avisos_pendientes(1u << 0 | 1u << 3);
    EXTI_PR |= 1u << 0;
    placa_ensena_avisos();
}
