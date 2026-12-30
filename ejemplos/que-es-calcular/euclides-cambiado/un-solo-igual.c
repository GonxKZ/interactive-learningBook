#include <stdio.h>

int mcd(int a, int b) {
  while (b = 0) {
    int resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

int main() {
  printf("%d\n", mcd(1071, 462));
}
