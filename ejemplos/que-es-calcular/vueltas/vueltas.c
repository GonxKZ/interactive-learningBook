// Euclides con dos números de veinte cifras: cuenta las vueltas.
#include <stdio.h>

int main(void) {
  unsigned long long a = 12200160415121876738ull;
  unsigned long long b = 7540113804746346429ull;
  int vueltas = 0;
  while (b != 0) {
    if (vueltas < 3) {
      printf("a = %llu, b = %llu\n", a, b);
    }
    unsigned long long resto = a % b;
    a = b;
    b = resto;
    vueltas++;
  }
  printf("mcd: %llu, en %d vueltas\n", a, vueltas);
  return 0;
}
