// Cuántos bytes se piden y cuántos se pueden usar, en glibc.
#include <malloc.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t pedidos[] = {0, 1, 24, 25, 40, 41, 100};
  for (int i = 0; i < 7; i++) {
    void *p = malloc(pedidos[i]);
    printf("pido %3zu, caben %3zu, direccion %% 16 = %d\n",
           pedidos[i], malloc_usable_size(p), (int)((uintptr_t)p % 16));
    free(p);
  }
  return 0;
}
