#include <stdio.h>
#include <string.h>

int main(void) {
  static unsigned char pantalla[120 * 160];
  memset(pantalla, 1, sizeof pantalla);
  int encendidos = 0;
  for (size_t i = 0; i < sizeof pantalla; i++) {
    encendidos += pantalla[i];
  }
  printf("%d puntos encendidos\n", encendidos);
  return 0;
}
