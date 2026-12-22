// La función cuenta las partículas por su cuenta. Compila y mueve solo una.
#include <stdio.h>

struct particula {
  int x; // posición
  int v; // velocidad
};

// region: avanzar
void avanzar(struct particula caja[]) {
  int n = sizeof caja / sizeof caja[0];
  for (int i = 0; i < n; i++) {
    caja[i].x += caja[i].v;
  }
}
// endregion

// region: main
int main(void) {
  struct particula caja[] = {{0, 1}, {3, 1}, {5, 1}, {6, 1}, {8, 1}};
  avanzar(caja);
  for (int i = 0; i < 5; i++) {
    printf("%d ", caja[i].x);
  }
  printf("\n");
  return 0;
}
// endregion
