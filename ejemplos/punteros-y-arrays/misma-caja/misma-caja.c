// La misma caja, medida desde los dos lados de una llamada.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

void medir(struct particula caja[]) {
  printf("en medir: empieza en %p, sizeof caja = %zu\n", (void *)caja, sizeof caja);
}

int main(void) {
  struct particula caja[] = {{0, 1}, {3, 1}, {5, 1}, {6, 1}, {8, 1}};
  printf("en main:  empieza en %p, sizeof caja = %zu\n", (void *)caja, sizeof caja);
  medir(caja);
  return 0;
}
