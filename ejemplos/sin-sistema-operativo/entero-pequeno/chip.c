#include "caja.h"

unsigned huella; // nadie la imprime: se queda en la SRAM

int main(void) {
  huella = simular(10);
  for (;;) {
  }
}
