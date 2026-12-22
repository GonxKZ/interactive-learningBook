// Entre los dos free, otra parte del programa ha pedido un trozo igual.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *a = malloc(sizeof *a);
  int *b = a;
  free(a);
  int *puntos = malloc(sizeof *puntos);
  free(b);
  int *vidas = malloc(sizeof *vidas);
  if (puntos == nullptr || vidas == nullptr) {
    return 1;
  }
  *puntos = 1000;
  *vidas = 3;
  printf("puntos: %d, vidas: %d\n", *puntos, *vidas);
  return 0;
}
