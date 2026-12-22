// Pedir la columna 5 de una fila de cuatro.
#include <stdio.h>

int main(void) {
  int m[3][4] = {{0, 1, 2, 3}, {10, 11, 12, 13}, {20, 21, 22, 23}};
  printf("%d\n", m[0][5]);
  return 0;
}
