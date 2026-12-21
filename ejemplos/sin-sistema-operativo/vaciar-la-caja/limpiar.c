#include <stddef.h>
#include <stdint.h>

// La dirección es múltiplo de 4, y aquí el tamaño también.
void __aeabi_memclr4(void *destino, size_t n) {
  uint32_t *hasta = destino;
  for (size_t i = 0; i < n / 4; i++) {
    hasta[i] = 0;
  }
}
