// Pedir sitio para n partículas de ocho bytes, con un n disparatado.
#include <stdio.h>
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

int main(int argc, char *argv[]) {
  if (argc < 2) {
    return 1;
  }
  size_t n = strtoull(argv[1], nullptr, 10);
  struct particula *con_malloc = malloc(n * sizeof *con_malloc);
  struct particula *con_calloc = calloc(n, sizeof *con_calloc);
  printf("n * 8 = %zu\n", n * sizeof *con_malloc);
  printf("malloc: %s\n", con_malloc == nullptr ? "nulo" : "da memoria");
  printf("calloc: %s\n", con_calloc == nullptr ? "nulo" : "da memoria");
  free(con_malloc);
  free(con_calloc);
  return 0;
}
