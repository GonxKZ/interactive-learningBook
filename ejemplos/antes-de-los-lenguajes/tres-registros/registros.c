#include <stdio.h>
#include <string.h>

static const char usos[] = "IJKLIJLIJK";

// region: lejos
// Cuánto falta para que se vuelva a usar `cual`. Si no se usa más, mucho.
static size_t falta(char cual, const char *despues) {
  const char *donde = strchr(despues, cual);
  return donde == nullptr ? sizeof usos : (size_t)(donde - despues);
}

static int el_que_mas_tarda(const char registros[3], const char *despues) {
  int peor = 0;
  for (int r = 1; r < 3; r++)
    if (falta(registros[r], despues) > falta(registros[peor], despues))
      peor = r;
  return peor;
}
// endregion

static int el_primero(const char[3], const char *) {
  static int turno;
  return turno++ % 3;
}

static int cargas(int (*elegir)(const char[3], const char *)) {
  char registros[4] = "---";
  int cuantas = 0;
  for (const char *uso = usos; *uso != '\0'; uso++) {
    bool esta = strchr(registros, *uso) != nullptr;
    if (!esta) {
      registros[elegir(registros, uso)] = *uso;
      cuantas++;
    }
    printf("  %c  %s %s\n", *uso, registros, esta ? "" : "carga");
  }
  return cuantas;
}

int main() {
  puts("por turno");
  printf("%d cargas\n", cargas(el_primero));
  puts("el que más tarda en volver");
  printf("%d cargas\n", cargas(el_que_mas_tarda));
}
