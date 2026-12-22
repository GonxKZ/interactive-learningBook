// Quien sabe cuántas hay es main, así que main lo dice.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

// region: avanzar
void avanzar(struct particula caja[], int n) {
  for (int i = 0; i < n; i++) {
    caja[i].x += caja[i].v;
  }
}
// endregion

int main(void) {
  struct particula caja[] = {{0, 1}, {3, 1}, {5, 1}, {6, 1}, {8, 1}};
  int n = sizeof caja / sizeof caja[0];
  avanzar(caja, n);
  for (int i = 0; i < n; i++) {
    printf("%d ", caja[i].x);
  }
  printf("\n");
  return 0;
}
