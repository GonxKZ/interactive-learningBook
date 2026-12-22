// Euclides con restas en lugar de restos. Se rinde tras un millón de vueltas.
#include <stdio.h>

void mcd_con_restas(int a, int b) {
  long vueltas = 0;
  while (a != b && vueltas < 1000000) {
    if (a > b) {
      a = a - b;
    } else {
      b = b - a;
    }
    vueltas++;
  }
  printf("tras %ld vueltas: a = %d, b = %d\n", vueltas, a, b);
}

int main(void) {
  mcd_con_restas(1071, 462);
  mcd_con_restas(5, 0);
  return 0;
}
