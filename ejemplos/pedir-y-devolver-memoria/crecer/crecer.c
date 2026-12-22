// Leer partículas hasta que se acaben, sin saber cuántas van a llegar.
#include <stdio.h>
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

// region: caja
struct caja {
  struct particula *datos;
  size_t cuantas;
  size_t caben;
};
// endregion

// region: meter
bool meter(struct caja *c, struct particula nueva) {
  if (c->cuantas == c->caben) {
    size_t caben = c->caben == 0 ? 4 : c->caben * 2;
    struct particula *mayor = realloc(c->datos, caben * sizeof *mayor);
    if (mayor == nullptr) {
      return false;
    }
    c->datos = mayor;
    c->caben = caben;
  }
  c->datos[c->cuantas] = nueva;
  c->cuantas++;
  return true;
}
// endregion

// region: main
int main(void) {
  struct caja c = {nullptr, 0, 0};
  struct particula p;
  while (scanf("%d %d", &p.x, &p.v) == 2) {
    if (!meter(&c, p)) {
      free(c.datos);
      return 1;
    }
  }
  printf("%zu particulas, sitio para %zu\n", c.cuantas, c.caben);
  free(c.datos);
  return 0;
}
// endregion
