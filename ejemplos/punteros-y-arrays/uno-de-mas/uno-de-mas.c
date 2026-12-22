// El bucle da una vuelta de más y mira una casilla que no existe.
#include <stdio.h>

int casillas[5] = {1, 4, 6, 7, 9};

// region: hay-alguien
int hay_alguien(int x) {
  for (int i = 0; i <= 5; i++) {
    if (casillas[i] == x) {
      return 1;
    }
  }
  return 0;
}
// endregion

int main(void) {
  printf("casilla 4: %s\n", hay_alguien(4) ? "ocupada" : "vacia");
  printf("casilla 5: %s\n", hay_alguien(5) ? "ocupada" : "vacia");
  return 0;
}
