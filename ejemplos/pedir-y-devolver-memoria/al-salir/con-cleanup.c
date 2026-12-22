// La extensión de GCC y Clang que ya hace algo parecido.
#include <stdio.h>
#include <stdlib.h>

// region: soltar
void soltar(int **p) {
  printf("se libera\n");
  free(*p);
}
// endregion

// region: usar
int usar(int cuantas) {
  [[gnu::cleanup(soltar)]] int *notas = malloc(10 * sizeof *notas);
  if (notas == nullptr) {
    return 1;
  }
  if (cuantas > 10) {
    printf("no caben\n");
    return 1;
  }
  printf("caben\n");
  return 0;
}
// endregion

int main(void) {
  usar(5);
  usar(50);
  return 0;
}
