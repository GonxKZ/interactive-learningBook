// El algoritmo de Euclides: escribe el estado al empezar cada vuelta.
// Sin argumentos usa 1071 y 462; con dos, los que le des: ./euclides 12 -18
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
  int a = 1071;
  int b = 462;
  if (argc == 3) {
    a = atoi(argv[1]);
    b = atoi(argv[2]);
  }
  // region: bucle
  while (b != 0) {
    printf("a = %d, b = %d\n", a, b);
    int resto = a % b;
    a = b;
    b = resto;
  }
  // endregion
  printf("a = %d, b = %d\n", a, b);
  printf("mcd: %d\n", a);
  return 0;
}
