// Pedir trozos de 16 GiB hasta que malloc diga que no, sin escribir en ellos.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t trozo = (size_t)16 << 30;
  size_t cuantos = 0;
  while (malloc(trozo) != nullptr) {
    cuantos++;
  }
  printf("%zu TiB\n", cuantos * 16 / 1024);
  return 0;
}
