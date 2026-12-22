// Leer tres renglones haciendo que falle cada petición, y luego uno malo.
#include "lista.h"
#include "pedir.h"

int hasta_fallar = 0;

void *pedir(size_t bytes) {
  hasta_fallar--;
  return hasta_fallar == 0 ? nullptr : malloc(bytes);
}

static void probar(char *texto, int cual) {
  FILE *f = tmpfile();
  if (f == nullptr) {
    return;
  }
  fputs(texto, f);
  rewind(f);
  hasta_fallar = cual;
  struct nudo *lista = nullptr;
  bool bien = leer(f, &lista);
  fprintf(stderr, "%s ", bien ? "leida" : "falla");
  liberar(lista);
  fclose(f);
}

int main(void) {
  for (int cual = 1; cual <= 7; cual++) {
    probar("uno\ndos\ntres\n", cual);
  }
  probar("uno\n!dos\n", 0);
  fprintf(stderr, "\n");
  return 0;
}
