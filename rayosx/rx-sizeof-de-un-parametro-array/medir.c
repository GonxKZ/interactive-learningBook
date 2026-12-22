#include <stddef.h>

struct particula {
  int x;
  int v;
};

size_t en_la_funcion(struct particula recibida[5]) {
  return sizeof recibida;
}

size_t donde_nace(void) {
  struct particula caja[5] = {{0, 1}};
  en_la_funcion(caja);
  return sizeof caja;
}
