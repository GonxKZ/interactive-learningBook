#include <stdint.h>
#include <string.h>

// Lo que va delante de cada celda guardada. Las letras van detrás.
struct celda {
  uint32_t fila;     // cuántas letras tiene la fila
  uint32_t columna;  // cuántas, la columna
  uint64_t cuando;   // microsegundos
  uint32_t valor;    // cuántos bytes tiene lo guardado
  unsigned char letras[];
};

// Menor que cero si `a` va antes en el archivo.
int compara(const struct celda *a, const struct celda *b) {
  uint32_t corta = a->fila < b->fila ? a->fila : b->fila;
  int orden = memcmp(a->letras, b->letras, corta);
  if (orden != 0) return orden;
  if (a->fila != b->fila) return a->fila < b->fila ? -1 : 1;
  corta = a->columna < b->columna ? a->columna : b->columna;
  orden = memcmp(a->letras + a->fila, b->letras + b->fila, corta);
  if (orden != 0) return orden;
  if (a->columna != b->columna) return a->columna < b->columna ? -1 : 1;
  return (a->cuando < b->cuando) - (a->cuando > b->cuando);
}

// La fecha, para comparar las claves de un solo memcmp.
uint64_t del_reves(uint64_t cuando) {
  return __builtin_bswap64(~cuando);
}
