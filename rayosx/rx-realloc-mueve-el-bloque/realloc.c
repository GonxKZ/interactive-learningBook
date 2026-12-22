#include <stdlib.h>

int mal(int *caja) {
  int *mayor = realloc(caja, 4000);
  if (mayor == nullptr) {
    return 0;
  }
  caja[0] = 50;
  return mayor[0];
}

int bien(int *caja) {
  int *mayor = realloc(caja, 4000);
  if (mayor == nullptr) {
    return 0;
  }
  caja = mayor;
  caja[0] = 50;
  return mayor[0];
}
