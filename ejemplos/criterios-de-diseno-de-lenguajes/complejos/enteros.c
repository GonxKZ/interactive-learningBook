#include <stdio.h>

int main(void) {
  _Complex int z = 2 + 3i;
  _Complex int cuadrado = z * z;
  printf("%d y %d\n", __real__ cuadrado, __imag__ cuadrado);
  return 0;
}
