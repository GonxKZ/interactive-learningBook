// Nadie mira si `b` es 0. Va escribiendo en los errores, que no esperan a que acabe el programa.
#include <stdio.h>

int main() {
  int a = 1071;
  int b = 462;
  while (true) {
    fprintf(stderr, "a = %d, b = %d\n", a, b);
    int resto = a % b;
    a = b;
    b = resto;
  }
}
