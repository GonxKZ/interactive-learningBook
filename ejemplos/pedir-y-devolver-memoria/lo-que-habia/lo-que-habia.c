// Lo que hay en un trozo recién dado, si antes fue de otro.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  char *clave = malloc(40);
  if (clave == nullptr) {
    return 1;
  }
  strcpy(clave, "la clave es perro-verde-1984");
  free(clave);

  char *otro = malloc(40);
  if (otro == nullptr) {
    return 1;
  }
  printf("%s\n", otro + 16);
  free(otro);
  return 0;
}
