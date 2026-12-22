// Si n es par, se divide entre 2; si es impar, pasa a 3n + 1. ¿Cuántos pasos hasta llegar a 1?
#include <stdio.h>

int main(void) {
  long n = 27;
  long maximo = n;
  int pasos = 0;
  while (n != 1) {
    if (n % 2 == 0) {
      n = n / 2;
    } else {
      n = 3 * n + 1;
    }
    if (n > maximo) {
      maximo = n;
    }
    pasos++;
  }
  printf("desde 27: %d pasos, el mayor valor fue %ld\n", pasos, maximo);
  return 0;
}
