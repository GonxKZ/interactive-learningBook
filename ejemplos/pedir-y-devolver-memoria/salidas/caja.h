// Una caja con las posiciones y las velocidades en dos arrays aparte.
#include <stddef.h>

struct caja {
  size_t n;
  int *x;
  int *v;
};

struct caja *crear(size_t n);
void destruir(struct caja *c);
