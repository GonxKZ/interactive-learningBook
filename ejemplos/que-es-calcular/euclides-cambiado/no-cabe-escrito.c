#include <stdio.h>

int mcd(int a, int b) {
  while (b != 0) {
    int resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

int main() {
  printf("mcd: %d\n", mcd(4294967301, 3));
}
