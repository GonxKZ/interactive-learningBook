// Una partícula que sigue existiendo cuando termina la función que la creó.
#include <stdio.h>
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

// region: nacer
struct particula *nacer(int x, int v) {
  struct particula *p = malloc(sizeof *p);
  if (p == nullptr) {
    return nullptr;
  }
  p->x = x;
  p->v = v;
  return p;
}
// endregion

// region: main
int main(void) {
  struct particula *p = nacer(3, 1);
  if (p == nullptr) {
    return 1;
  }
  p->x += p->v;
  printf("%d\n", p->x);
  free(p);
  return 0;
}
// endregion
