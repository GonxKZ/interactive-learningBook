// Un nombre de catorce letras llena el array, y el cero no cabe.
#include <stdio.h>

struct entrada {
  unsigned short numero;
  char nombre[14];
};

int main(void) {
  struct entrada directorio[3] = {
      {41, "particulas.out"},
      {16961, "caja.c"},
      {57, "notas"},
  };
  printf("[%s]\n", directorio[0].nombre);
  printf("[%.14s]\n", directorio[0].nombre);
  return 0;
}
