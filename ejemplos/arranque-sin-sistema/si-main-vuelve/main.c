#include "caja.h"

int pasos;
unsigned huella;

int main(void) {
  while (pasos < 10) {
    paso();
    pasos++;
  }
  huella = huella_de_la_caja();
  return 0;
}
