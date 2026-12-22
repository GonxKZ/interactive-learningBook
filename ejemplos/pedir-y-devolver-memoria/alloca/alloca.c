// Pedir memoria en la pila, con un tamaño que llega de fuera.
#include <alloca.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
  if (argc < 2) {
    return 1;
  }
  size_t n = strtoull(argv[1], nullptr, 10);
  char *letras = alloca(n);
  memset(letras, 'a', n);
  printf("la ultima es una %c\n", letras[n - 1]);
  return 0;
}
