#include <stdio.h>

int mcd(int a, int b) {
  while (b != 0) {
    printf("a = %d, b = %d\n", a, b);
    int resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

int main() {
  long grande = 4294967301;
  printf("mcd: %d\n", mcd(grande, 3));
}
