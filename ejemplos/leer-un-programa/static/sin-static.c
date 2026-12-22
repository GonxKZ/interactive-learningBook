// Una variable de la función, que nace en cada llamada.
#include <stdio.h>

int llamadas(void) {
  int cuenta = 0;
  cuenta = cuenta + 1;
  return cuenta;
}

int main(void) {
  printf("%d ", llamadas());
  printf("%d ", llamadas());
  printf("%d\n", llamadas());
  return 0;
}
