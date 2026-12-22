// Lo mismo, con una línea que anuncia doble antes de main.
#include <stdio.h>

int doble(int n);

int main(void) {
  printf("%d\n", doble(21));
  return 0;
}

int doble(int n) {
  return 2 * n;
}
