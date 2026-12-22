// Guardar la dirección de una partícula y después meter más.
#include <stdio.h>
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

// region: main
int main(void) {
  struct particula *caja = malloc(4 * sizeof *caja);
  if (caja == nullptr) {
    return 1;
  }
  caja[0] = (struct particula){3, 1};
  struct particula *elegida = &caja[0];
  printf("la elegida esta en la casilla %d\n", elegida->x);

  struct particula *mayor = realloc(caja, 1000 * sizeof *caja);
  if (mayor == nullptr) {
    free(caja);
    return 1;
  }
  caja = mayor;
  elegida->x = 50;
  printf("caja[0].x = %d\n", caja[0].x);
  free(caja);
  return 0;
}
// endregion
