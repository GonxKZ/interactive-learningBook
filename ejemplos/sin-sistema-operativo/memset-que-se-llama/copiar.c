#include <stddef.h>

void *memcpy(void *restrict destino, const void *restrict origen, size_t n) {
  unsigned char *hasta = destino;
  const unsigned char *desde = origen;
  for (size_t i = 0; i < n; i++) {
    hasta[i] = desde[i];
  }
  return destino;
}
