// Cuatro maneras de escribir el mismo elemento, y un índice negativo que es correcto.
#include <stdio.h>

int main(void) {
  int a[5] = {10, 11, 12, 13, 14};
  printf("%d %d %d %d\n", a[3], *(a + 3), *(3 + a), 3[a]);
  int *p = &a[4];
  printf("%d\n", p[-1]);
  return 0;
}
