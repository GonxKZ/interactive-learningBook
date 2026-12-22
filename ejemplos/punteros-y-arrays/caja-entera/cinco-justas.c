// Un puntero al array entero no olvida cuántas son.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

// region: avanzar
void avanzar(struct particula (*caja)[5]) {
  int n = sizeof *caja / sizeof (*caja)[0];
  for (int i = 0; i < n; i++) {
    (*caja)[i].x += (*caja)[i].v;
  }
}
// endregion

int main(void) {
  struct particula caja[] = {{0, 1}, {3, 1}, {5, 1}, {6, 1}, {8, 1}};
  avanzar(&caja);
  for (int i = 0; i < 5; i++) {
    printf("%d ", caja[i].x);
  }
  printf("\n");
  return 0;
}
