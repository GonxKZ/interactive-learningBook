// Un texto al que le quitamos el cero del final, y lo que hace %s con él.
#include <stdio.h>
#include <string.h>

struct dos_textos {
  char fila[4];
  char nota[6];
};

int main(void) {
  struct dos_textos t = {{'o', '.', 'o', '\0'}, "hola"};
  printf("con el cero: [%s], strlen da %d\n", t.fila, (int)strlen(t.fila));
  t.fila[3] = '.'; // donde estaba el cero, ahora hay un punto
  printf("sin el cero: [%s]\n", t.fila);
  return 0;
}
