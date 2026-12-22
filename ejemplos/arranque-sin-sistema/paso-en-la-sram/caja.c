#include "caja.h"

struct particula caja[4] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};

[[gnu::section(".en_la_sram")]] void paso(void) {
  for (int i = 0; i < 4; i++) {
    int nueva = caja[i].x + caja[i].v;
    if (nueva < 0 || nueva > 9) {
      caja[i].v = -caja[i].v;
      nueva = caja[i].x + caja[i].v;
    }
    caja[i].x = nueva;
  }
}

unsigned huella_de_la_caja(void) {
  unsigned huella = 0;
  for (int i = 0; i < 4; i++) {
    huella = huella * 31u + (unsigned)caja[i].x;
  }
  return huella;
}
