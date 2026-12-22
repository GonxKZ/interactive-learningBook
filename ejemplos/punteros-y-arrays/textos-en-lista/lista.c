// Los mismos tres textos en una tabla de casillas y en una lista de punteros.
#include <stdio.h>

int main(void) {
  char tabla[3][10] = {"sol", "miercoles", "mar"};
  const char *lista[3] = {"sol", "miercoles", "mar"};
  printf("tabla: %zu bytes, %zu por fila\n", sizeof tabla, sizeof tabla[0]);
  printf("lista: %zu bytes, %zu por puntero\n", sizeof lista, sizeof lista[0]);
  printf("%s %s\n", tabla[1], lista[1]);
  return 0;
}
