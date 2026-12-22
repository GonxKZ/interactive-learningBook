// La división de Hoare: resta el divisor hasta que ya no cabe.
#include <stdio.h>

int main(void) {
  int x = 17;
  int y = 5;
  int r = x;
  int q = 0;
  // region: bucle
  while (r >= y) {
    printf("r = %d, q = %d, r + y * q = %d\n", r, q, r + y * q);
    r = r - y;
    q = q + 1;
  }
  // endregion
  printf("r = %d, q = %d, r + y * q = %d\n", r, q, r + y * q);
  return 0;
}
