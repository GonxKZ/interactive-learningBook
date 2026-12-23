#include <stdio.h>

int main(void) {
  int a = 1, b = 10;
  int c = a++ + ++b;
  printf("a = %d, b = %d, c = %d\n", a, b, c);
}
