#include <stdio.h>

long cuadrados(long n) {
  long s = 0;
  for (long i = 0; i < n; i++) s += i * i;
  return s;
}

int main(void) {
  printf("%ld\n", cuadrados(1000));
}
