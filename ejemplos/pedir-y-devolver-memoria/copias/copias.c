// Cuántos elementos se copian al meter un millón, según cómo se crezca.
#include <stdio.h>

// region: cuentas
size_t mas_uno(size_t caben) { return caben + 1; }
size_t mas_mil(size_t caben) { return caben + 1000; }
size_t por_uno_y_medio(size_t caben) { return caben + caben / 2 + 1; }
size_t por_dos(size_t caben) { return caben * 2 + 1; }

void contar(const char *nombre, size_t (*crecer)(size_t)) {
  size_t caben = 0;
  size_t mudanzas = 0;
  size_t copias = 0;
  while (caben < 1000000) {
    copias += caben;
    caben = crecer(caben);
    mudanzas++;
  }
  printf("%-8s %7zu mudanzas, %12zu copias\n", nombre, mudanzas, copias);
}
// endregion

int main(void) {
  contar("+ 1", mas_uno);
  contar("+ 1000", mas_mil);
  contar("x 1,5", por_uno_y_medio);
  contar("x 2", por_dos);
  return 0;
}
