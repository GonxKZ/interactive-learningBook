// El mismo array, metido en una struct, sí se copia: al dar valor y al llamar a una función.
#include <stdio.h>

struct bolsa {
  int dentro[5];
};

void borrar(struct bolsa copia) {
  copia.dentro[0] = 0;
  printf("en borrar: %d, sizeof = %zu\n", copia.dentro[0], sizeof copia.dentro);
}

int main(void) {
  struct bolsa a = {{1, 2, 3, 4, 5}};
  struct bolsa b;
  b = a;
  borrar(b);
  printf("en main:   %d\n", b.dentro[0]);
  return 0;
}
