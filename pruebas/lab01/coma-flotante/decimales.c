/*
 * Los decimales según la biblioteca de C (glibc).
 *
 *     decimales leer <formato> <modo>    una línea con un decimal → su patrón en hexadecimal
 *     decimales escribir <formato>       una línea con un patrón en hexadecimal → el número con todas sus cifras
 *
 * formato: 0 binary16 (solo para escribir: glibc no trae `strtof16`), 1 binary32, 2 binary64 · modo: 0 al par, 1 hacia cero, 2 hacia arriba, 3 hacia abajo
 */
#include <fenv.h>
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char **argv) {
  if (argc < 3) return 2;
  const int formato = atoi(argv[2]);
  static char linea[4096];
  if (strcmp(argv[1], "leer") == 0) {
    static const int modos[4] = {FE_TONEAREST, FE_TOWARDZERO, FE_UPWARD, FE_DOWNWARD};
    if (argc != 4 || fesetround(modos[atoi(argv[3])]) != 0) return 2;
    while (fgets(linea, sizeof linea, stdin) != NULL) {
      union { float f; double d; uint64_t bits; } x = {.bits = 0};
      if (formato == 1) x.f = strtof(linea, NULL);
      else x.d = strtod(linea, NULL);
      printf("%" PRIx64 "\n", x.bits);
    }
    return 0;
  }
  while (fgets(linea, sizeof linea, stdin) != NULL) {
    union { uint64_t bits; _Float16 h; float f; double d; } x = {.bits = strtoull(linea, NULL, 16)};
    const double valor = formato == 0 ? (double)x.h : formato == 1 ? (double)x.f : x.d;
    /* El menor subnormal de binary64 es 2^−1074: con 1.074 decimales no falta ninguna cifra. */
    printf("%.1074f\n", valor);
  }
  return 0;
}
