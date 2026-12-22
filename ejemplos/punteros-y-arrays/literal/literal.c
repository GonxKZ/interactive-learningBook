// El mismo texto, copiado en un array y señalado con un puntero.
#include <stdio.h>

int main(void) {
  char copia[] = "hola";
  copia[0] = 'H';
  fprintf(stderr, "%s\n", copia);

  char *directo = "hola";
  directo[0] = 'H';
  fprintf(stderr, "%s\n", directo);
  return 0;
}
