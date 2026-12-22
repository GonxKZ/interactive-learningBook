// Copiar byte a byte, prometiendo que destino y origen no se pisan.
#include <stddef.h>

void copiar(char *restrict destino, const char *restrict origen, size_t n) {
  for (size_t i = 0; i < n; i++) {
    destino[i] = origen[i];
  }
}
