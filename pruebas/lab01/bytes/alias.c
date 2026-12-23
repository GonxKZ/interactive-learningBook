/*
 * Lo que cuesta mentirle al compilador: guardar un 1 con un `uint32_t *`, un 0 con un `float *` en la misma
 * dirección, y volver a leer con el primero. Escribe lo que da con punteros y lo que da con `memcpy`.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

__attribute__((noinline)) static uint32_t con_punteros(uint32_t *entero, float *real) {
  *entero = 1;
  *real = 0.0f;
  return *entero;
}

__attribute__((noinline)) static uint32_t con_memcpy(void *entero, void *real) {
  uint32_t uno = 1, leido;
  float cero = 0.0f;
  memcpy(entero, &uno, sizeof uno);
  memcpy(real, &cero, sizeof cero);
  memcpy(&leido, entero, sizeof leido);
  return leido;
}

int main(void) {
  void *sitio = calloc(16, 1);
  if (sitio == NULL) return 1;
  uint32_t punteros = con_punteros(sitio, sitio);
  uint32_t copiando = con_memcpy(sitio, sitio);
  printf("%u %u\n", punteros, copiando);
  free(sitio);
  return 0;
}
