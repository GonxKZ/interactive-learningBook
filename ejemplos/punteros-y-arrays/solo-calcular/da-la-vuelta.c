// ¿Se sale de la memoria sumar n a p? La pregunta, mal hecha y bien hecha.
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

// region: preguntas
int da_la_vuelta(const char *p, size_t n) {
  return p + n < p;
}

int cabe(const char *p, size_t n, const char *fin) {
  return n <= (size_t)(fin - p);
}
// endregion

int main(void) {
  char datos[64];
  size_t enorme = SIZE_MAX - 100;
  printf("da la vuelta: %d\n", da_la_vuelta(datos, enorme));
  printf("cabe: %d\n", cabe(datos, enorme, datos + 64));
  return 0;
}
