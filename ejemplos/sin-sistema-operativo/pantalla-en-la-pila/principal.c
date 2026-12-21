#include "caja.h"

struct particula caja[PARTICULAS];
int quietas;

int main(void) {
  for (int i = 0; i < PARTICULAS; i++) {
    caja[i].x = i % COLUMNAS;
    caja[i].v = i % 2 == 0 ? 1 : -1;
  }
  dibujar();
  quietas = 0;
  for (int i = 0; i < PARTICULAS; i++) {
    if (caja[i].v == 0) {
      quietas++;
    }
  }
#if __STDC_HOSTED__
  return quietas;
#else
  for (;;) {
  }
#endif
}
