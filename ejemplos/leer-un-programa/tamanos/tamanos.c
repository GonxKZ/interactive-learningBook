// Cuántos bytes ocupa cada cosa del programa de las partículas, según sizeof.
#include <stdio.h>
#include <string.h>

struct particula {
  int x;
  int v;
};

int main(void) {
  struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};
  char fila[11] = "o..o...o.o";
  printf("un char:           %d byte\n", (int)sizeof(char));
  printf("un int:            %d bytes\n", (int)sizeof(int));
  printf("un double:         %d bytes\n", (int)sizeof(double));
  printf("una particula:     %d bytes\n", (int)sizeof caja[0]);
  printf("toda la caja:      %d bytes\n", (int)sizeof caja);
  printf("particulas:        %d\n", (int)(sizeof caja / sizeof caja[0]));
  printf("fila, con su cero: %d bytes\n", (int)sizeof fila);
  printf("strlen(fila):      %d letras\n", (int)strlen(fila));
  return 0;
}
