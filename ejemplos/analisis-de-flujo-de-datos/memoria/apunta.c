#include <stdio.h>

// region: dos
int con_puntero(int *p, int *q) {
  *p = 1;
  *q = 2;
  return *p;
}

int con_variable(int *q) {
  int x = 1;
  *q = 2;
  return x;
}
// endregion

int main(void) {
  int a = 0;
  int b = 0;
  printf("distintos: %d\n", con_puntero(&a, &b));
  printf("el mismo:  %d\n", con_puntero(&a, &a));
}
