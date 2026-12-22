// El algoritmo de Euclides del capítulo anterior, escribiendo a y b en cada vuelta.
#include <stdio.h>

int main(void) {
  int a = 1071;
  int b = 462;
  while (b != 0) {
    printf("a = %d, b = %d\n", a, b);
    int resto = a % b;
    a = b;
    b = resto;
  }
  printf("el maximo comun divisor es %d\n", a);
  return 0;
}
