// pasos se declara const: el compilador no deja darle otro valor.
#include <stdio.h>

int main(void) {
  const int pasos = 10;
  pasos = 11;
  printf("%d\n", pasos);
  return 0;
}
