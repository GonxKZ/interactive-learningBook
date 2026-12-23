// Liberar diciendo cuánto se había pedido, como permite C23.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  double *medidas = malloc(10 * sizeof *medidas);
  if (medidas == nullptr) {
    return 1;
  }
  free_sized(medidas, 10 * sizeof *medidas);
  printf("liberado\n");
  return 0;
}
