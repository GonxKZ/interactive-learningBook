#include "placa.h"

void esperar(void);

int main(void) {
    placa_llega_un_byte_en(100, 'A');
    esperar();
    placa_dice("esperar() ha vuelto");
}
