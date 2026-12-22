// Dos punteros al mismo trozo, y los dos se creen el dueño.
#include <stdlib.h>

int main(void) {
  int *a = malloc(sizeof *a);
  int *b = a;
  free(a);
  free(b);
  return 0;
}
