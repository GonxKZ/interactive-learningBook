// La misma variable con static: un solo sitio para todas las llamadas.
#include <stdio.h>

int llamadas(void) {
  static int cuenta = 0;
  cuenta = cuenta + 1;
  return cuenta;
}

int main(void) {
  printf("%d ", llamadas());
  printf("%d ", llamadas());
  printf("%d\n", llamadas());
  return 0;
}
