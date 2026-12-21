#include <stddef.h>

void *memset(void *destino, int valor, size_t n) {
  unsigned char *hasta = destino;
  for (size_t i = 0; i < n; i++) {
    hasta[i] = (unsigned char)valor;
  }
  return destino;
}
