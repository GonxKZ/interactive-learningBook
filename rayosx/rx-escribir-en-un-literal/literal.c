#include <stdio.h>

int main(void) {
  char copia[] = "hola";
  copia[0] = 'H';
  puts(copia);

  char *directo = "adios";
  directo[0] = 'A';
  puts(directo);
  return 0;
}
