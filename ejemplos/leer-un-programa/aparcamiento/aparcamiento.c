// El contador del aparcamiento de que-es-calcular, escrito como máquina de estados.
#include <stdio.h>

enum suceso { NADA, ENTRA, SALE, ENTRA_Y_SALE };

int contar(int coches, enum suceso s, int plazas) {
  switch (s) {
  case ENTRA:
    if (coches < plazas) {
      coches++;
    }
    break;
  case SALE:
    if (coches > 0) {
      coches--;
    }
    break;
  case ENTRA_Y_SALE: // uno entra y otro sale a la vez: no cambia nada
  case NADA:
    break;
  }
  return coches;
}

int main(void) {
  enum suceso dia[] = {ENTRA, ENTRA, ENTRA_Y_SALE, SALE, NADA, ENTRA};
  int coches = 0;
  for (int i = 0; i < (int)(sizeof dia / sizeof dia[0]); i++) {
    coches = contar(coches, dia[i], 3);
    printf("suceso %d -> %d coches\n", dia[i], coches);
  }
  return coches;
}
