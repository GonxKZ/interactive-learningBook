#include <stdio.h>

int main(void) {
  struct {
    int cajas[4];
    int clave;
  } memoria = {{10, 20, 30, 40}, 1234};
  int indice = 4;
  printf("%d\n", memoria.cajas[indice]);
  return 0;
}
