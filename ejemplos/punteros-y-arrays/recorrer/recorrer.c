// Sumar un array con un puntero que avanza hasta pasar del último.
#include <stdio.h>

int main(void) {
  int casillas[5] = {1, 4, 6, 7, 9};
  int *fin = casillas + 5;
  int suma = 0;
  for (int *p = casillas; p != fin; p++) {
    suma += *p;
  }
  printf("suma %d\n", suma);
  return 0;
}
