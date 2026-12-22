// Llenar un vector de un millón de enteros que crece por un factor.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

// region: main
int main(int argc, char *argv[]) {
  if (argc < 3) {
    return 1;
  }
  size_t por = strtoull(argv[1], nullptr, 10);
  size_t entre = strtoull(argv[2], nullptr, 10);
  size_t caben = 4;
  size_t copias = 0;
  int crece = 0;
  int mudanzas = 0;
  int *v = malloc(caben * sizeof *v);
  for (size_t n = 0; v != nullptr && n < 1000000; n++) {
    if (n == caben) {
      uintptr_t antes = (uintptr_t)v;
      caben = caben * por / entre;
      int *mayor = realloc(v, caben * sizeof *v);
      if (mayor == nullptr) {
        break;
      }
      v = mayor;
      crece++;
      copias += n;
      mudanzas += (uintptr_t)v != antes;
    }
    v[n] = (int)n;
  }
  printf("crece %d veces y se muda %d\n", crece, mudanzas);
  printf("copias si se mudara siempre: %zu\n", copias);
  printf("al final caben %zu\n", caben);
  free(v);
  return 0;
}
// endregion
