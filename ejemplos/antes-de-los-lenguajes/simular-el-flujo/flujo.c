#include <stdio.h>

enum bloque { LEER, COMPARAR, SUMAR, ESCRIBIR, BLOQUES };
static const char *const nombres[] = {"leer", "comparar", "sumar",
                                      "escribir"};

static unsigned semilla = 1957;

// region: azar
// Verdadero una vez de cada `cuantas`, más o menos.
static bool una_de_cada(unsigned cuantas) {
  semilla = semilla * 1103515245 + 12345;
  return (semilla >> 16) % cuantas == 0;
}
// endregion

// region: siguiente
static enum bloque siguiente(enum bloque ahora, int *i) {
  switch (ahora) {
    case LEER:
      *i = 1;
      return COMPARAR;
    case COMPARAR:  // IF (ARG - ALPHA(I)) 4, 3, 3
      return una_de_cada(12) ? ESCRIBIR : SUMAR;
    case SUMAR:  // el final del DO 3 I = 1, 25
      *i = *i + 1;
      return *i <= 25 ? COMPARAR : ESCRIBIR;
    default:
      return LEER;
  }
}
// endregion

int main() {
  int veces[BLOQUES][BLOQUES] = {};
  enum bloque ahora = LEER;
  for (int i = 1, pasos = 0; pasos < 10'000; pasos++) {
    enum bloque despues = siguiente(ahora, &i);
    veces[despues][ahora]++;
    ahora = despues;
  }
  for (int b = 0; b < BLOQUES; b++)
    for (int antes = 0; antes < BLOQUES; antes++)
      if (veces[b][antes] > 0)
        printf("a %-9s desde %-9s %5d\n", nombres[b], nombres[antes],
               veces[b][antes]);
}
