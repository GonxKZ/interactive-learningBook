#include "caja.h"

int pasos;
unsigned huella;
int recorrido[2100]; // por dónde ha pasado la primera partícula

int main(void) {
  while (pasos < 2100) {
    recorrido[pasos] = caja[0].x;
    paso();
    pasos++;
  }
  huella = huella_de_la_caja();
  for (;;) {
  }
}
