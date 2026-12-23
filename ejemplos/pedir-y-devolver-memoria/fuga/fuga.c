// Una función que pide sitio para un aviso y se olvida de liberarlo.
#include <stdio.h>
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

// region: avisar
void avisar(struct particula p) {
  char *texto = malloc(40);
  if (texto == nullptr) {
    return;
  }
  snprintf(texto, 40, "particula en la casilla %d", p.x);
  puts(texto);
}
// endregion

int main(void) {
  avisar((struct particula){3, 1});
  avisar((struct particula){5, 1});
  return 0;
}
