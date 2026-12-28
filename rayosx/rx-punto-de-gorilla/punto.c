#include <stdint.h>
#include <string.h>

// Lo que se recuerda de una serie para apuntar la medida siguiente.
struct serie {
  int64_t hora;    // la de la última medida
  int64_t salto;   // lo que pasó entre las dos últimas
  double valor;    // la última medida
  uint8_t ceros;   // los que tenía delante lo último que cambió
  uint8_t cola;    // y los que tenía detrás
};

// Cero si ha llegado a la misma distancia que la anterior.
int64_t cambio(const struct serie *s, int64_t hora) {
  return hora - s->hora - s->salto;
}

// Los bits que cuesta apuntar una medida.
int bits(const struct serie *s, double nuevo) {
  uint64_t antes, ahora;
  memcpy(&antes, &s->valor, sizeof antes);
  memcpy(&ahora, &nuevo, sizeof ahora);
  uint64_t distinto = antes ^ ahora;
  if (distinto == 0) return 1;
  int ceros = __builtin_clzll(distinto);
  int cola = __builtin_ctzll(distinto);
  if (ceros >= s->ceros && cola >= s->cola)
    return 2 + 64 - s->ceros - s->cola;
  if (ceros > 31) ceros = 31;  // solo hay cinco bits para decirlo
  return 2 + 5 + 6 + 64 - ceros - cola;
}
