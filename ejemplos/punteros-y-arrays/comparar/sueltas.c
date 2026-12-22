// ¿Qué variable va antes en la memoria? La norma no deja preguntarlo con <.
#include <stdio.h>

int main(void) {
  int primera = 1;
  int segunda = 2;
  printf("&primera < &segunda: %d\n", &primera < &segunda);
  return 0;
}
