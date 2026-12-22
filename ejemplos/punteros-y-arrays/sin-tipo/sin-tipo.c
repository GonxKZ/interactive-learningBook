// void * acepta cualquier dirección y no sabe avanzar.
#include <stdio.h>
#include <string.h>

struct particula {
  int x;
  int v;
};

// region: copiar
void copiar(void *destino, const void *origen, size_t bytes) {
  unsigned char *d = destino;
  const unsigned char *o = origen;
  for (size_t i = 0; i < bytes; i++) {
    d[i] = o[i];
  }
}
// endregion

int main(void) {
  struct particula una = {3, -1};
  struct particula otra;
  copiar(&otra, &una, sizeof una);
  double medidas[2] = {0.5, 2.5};
  double copia[2];
  copiar(copia, medidas, sizeof medidas);
  printf("%d %d, %.1f %.1f\n", otra.x, otra.v, copia[0], copia[1]);
  return 0;
}
