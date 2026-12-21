#include <stddef.h>

void *memcpy(void *destino, const void *origen, size_t n) {
  unsigned char *hasta = destino;
  const unsigned char *desde = origen;
  for (size_t i = 0; i < n; i++) {
    hasta[i] = desde[i];
  }
  return destino;
}

// Así la llama Clang en un Cortex-M cuando las dos direcciones son múltiplos de 4.
void __aeabi_memcpy4(void *destino, const void *origen, size_t n) {
  memcpy(destino, origen, n);
}
