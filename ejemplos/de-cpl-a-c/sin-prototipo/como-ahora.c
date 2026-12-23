#include <stdio.h>

double mitad(double x); /* dice también lo que recibe */

int main(void) {
  printf("%s\n", mitad(7) == 3.5 ? "da 3.5" : "no da 3.5");
  return 0;
}
