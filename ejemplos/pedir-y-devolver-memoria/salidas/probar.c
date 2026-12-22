// Crear la caja tres veces, y que falle una petición distinta cada vez.
#include <stdio.h>
#include "caja.h"
#include "pedir.h"

int hasta_fallar = 0;

// region: pedir
void *pedir(size_t bytes) {
  hasta_fallar--;
  return hasta_fallar == 0 ? nullptr : malloc(bytes);
}
// endregion

// region: main
int main(void) {
  for (int cual = 1; cual <= 4; cual++) {
    hasta_fallar = cual;
    struct caja *c = crear(100);
    printf("si falla la %d: %s\n", cual, c == nullptr ? "nulo" : "hay caja");
    destruir(c);
  }
  return 0;
}
// endregion
