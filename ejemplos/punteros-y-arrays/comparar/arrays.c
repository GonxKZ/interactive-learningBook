// == entre dos arrays compara dónde están, no lo que guardan.
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[3] = {1, 2, 3};
  int b[3] = {1, 2, 3};
  printf("a == b: %d\n", a == b);
  printf("mismos bytes: %d\n", memcmp(a, b, sizeof a) == 0);
  return 0;
}
