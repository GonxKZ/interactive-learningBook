#include <math.h>
#include <stdio.h>

int main(void) {
  double x = 2;
  printf("%.3f\n", (x > 1 ? sin : cos)(x));
  return 0;
}
