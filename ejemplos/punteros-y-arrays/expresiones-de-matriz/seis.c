// Seis expresiones con m, y a cuántos bytes del principio apunta cada una.
#include <stdio.h>

int main(void) {
  int m[3][4] = {{0}};
  char *principio = (char *)m;
  printf("m             %2td\n", (char *)m - principio);
  printf("*m            %2td\n", (char *)*m - principio);
  printf("m[2]          %2td\n", (char *)m[2] - principio);
  printf("&m[2]         %2td\n", (char *)&m[2] - principio);
  printf("m + 2         %2td\n", (char *)(m + 2) - principio);
  printf("*(m + 2) + 3  %2td\n", (char *)(*(m + 2) + 3) - principio);
  return 0;
}
