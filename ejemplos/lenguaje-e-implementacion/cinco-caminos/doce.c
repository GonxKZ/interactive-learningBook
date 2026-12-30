#include <stdio.h>

int suma(int a, int b) { return a + b; }

int main(void) {
  int s = 0;
  for (int i = 0; i < 12; i++)
    if (i % 10) s = suma(s, i);
  printf("s = %d\n", s);
}
