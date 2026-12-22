// main usa doble, pero el compilador no la ha visto todavía.
#include <stdio.h>

int main(void) {
  printf("%d\n", doble(21));
  return 0;
}

int doble(int n) {
  return 2 * n;
}
