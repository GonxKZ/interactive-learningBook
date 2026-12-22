// Pedir memoria que empiece en un múltiplo de 64, y dos peticiones mal hechas.
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  void *linea = aligned_alloc(64, 128);
  int resto = (int)((uintptr_t)linea % 64);
  printf("aligned_alloc(64, 128): resto %d\n", resto);
  free(linea);

  void *rara = aligned_alloc(48, 96);
  printf("aligned_alloc(48, 96):  %s\n", rara == nullptr ? "nulo" : "vale");
  free(rara);

  void *p = nullptr;
  int fallo = posix_memalign(&p, 4, 128);
  printf("posix_memalign con 4:   %s\n", strerror(fallo));
  free(p);
  return 0;
}
