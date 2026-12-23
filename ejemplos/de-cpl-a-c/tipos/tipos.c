#include <stdio.h>

enum { INT = 1, DOUBLE = 2 };                                /* los cuatro bits de la derecha */
enum { PUNTERO = 1 << 4, FUNCION = 2 << 4, ARRAY = 3 << 4 }; /* la primera capa, encima */

static void di(unsigned tipo) {
  static const char *const capas[] = {"", "puntero a ", "función que devuelve ", "array de "};
  for (unsigned resto = tipo >> 4; resto != 0; resto >>= 2) printf("%s", capas[resto & 3]);
  puts((tipo & 15) == INT ? "int" : "double");
}

int main(void) {
  di(FUNCION + (PUNTERO << 2) + INT);
  di(PUNTERO + (FUNCION << 2) + INT);
  di(ARRAY + (PUNTERO << 2) + INT);
  di(ARRAY + (PUNTERO << 2) + (FUNCION << 4) + DOUBLE);
}
