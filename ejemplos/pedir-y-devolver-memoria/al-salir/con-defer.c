// Lo que propone el borrador. GCC 15 todavía no lo entiende.
#include <stdlib.h>

int main(void) {
  int *notas = malloc(10 * sizeof *notas);
  if (notas == nullptr) {
    return 1;
  }
  _Defer free(notas);
  notas[0] = 7;
  return notas[0] - 7;
}
