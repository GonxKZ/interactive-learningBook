#include "apuntes.h"

[[gnu::constructor]] static void preparar_la_caja(void) {
  apuntar('c');
}

[[gnu::constructor(200)]] static void encender_el_reloj(void) {
  apuntar('r');
}

int main(void) {
  apuntar('m');
  for (;;) {
  }
}
