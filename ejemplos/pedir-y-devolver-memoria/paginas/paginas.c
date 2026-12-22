// Cuánta memoria física tiene el proceso antes y después de cada paso.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: residente
void apuntar(const char *cuando) {
  long total = 0;
  long residentes = 0;
  FILE *f = fopen("/proc/self/statm", "r");
  if (f == nullptr || fscanf(f, "%ld %ld", &total, &residentes) != 2) {
    exit(1);
  }
  fclose(f);
  printf("%-28s %4ld MiB\n", cuando, residentes * 4 / 1024);
}
// endregion

enum { MIB = 1024 * 1024, TROZOS = 100 * 1024 };

int main(void) {
  apuntar("al empezar");
  char *grande = malloc(100 * MIB);
  apuntar("pedidos 100 MiB");
  memset(grande, 1, 100 * MIB);
  apuntar("escritos");
  free(grande);
  apuntar("liberados");

  static char *trozos[TROZOS];
  for (int i = 0; i < TROZOS; i++) {
    trozos[i] = malloc(1000);
    memset(trozos[i], 1, 1000);
  }
  apuntar("en 102 400 trozos pequenos");
  for (int i = 0; i < TROZOS - 1; i++) {
    free(trozos[i]);
  }
  apuntar("liberados todos menos uno");
  free(trozos[TROZOS - 1]);
  apuntar("liberado el ultimo");
  return 0;
}
