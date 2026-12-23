// Cuántos bytes avanza un puntero al sumarle 1, según a qué apunta.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

int main(void) {
  char letras[3];
  int casillas[3];
  double medidas[3];
  struct particula caja[3];
  printf("char:             %td\n", (char *)(letras + 1) - (char *)letras);
  printf("int:              %td\n", (char *)(casillas + 1) - (char *)casillas);
  printf("double:           %td\n", (char *)(medidas + 1) - (char *)medidas);
  printf("struct particula: %td\n", (char *)(caja + 1) - (char *)caja);
  return 0;
}
