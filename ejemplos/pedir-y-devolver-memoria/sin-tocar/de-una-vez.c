// Pedirlo todo de una vez.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  void *p = malloc((size_t)1 << 40);
  printf("1 TiB de una vez: %s\n", p == nullptr ? "no" : "si");
  free(p);
  return 0;
}
