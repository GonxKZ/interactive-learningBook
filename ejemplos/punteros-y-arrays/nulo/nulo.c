// Leer a través de un puntero nulo.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

int main(void) {
  struct particula *p = nullptr;
  fprintf(stderr, "p == nullptr: %d\n", p == nullptr);
  int velocidad = p->v;
  fprintf(stderr, "sigo aqui\n");
  return 0;
}
