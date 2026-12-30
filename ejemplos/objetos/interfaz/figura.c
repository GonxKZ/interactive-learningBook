#include "figura.h"
#include <stdio.h>

// region: metodos
static double area_cuadrado(const struct figura *f) { return f->lado * f->lado; }
static const char *nombre_cuadrado(const struct figura *) { return "cuadrado"; }
static const struct operaciones CUADRADO = {area_cuadrado, nombre_cuadrado};
// endregion

// region: usa
static void cuenta(const struct figura *f) {
  printf("%s de %g\n", f->sabe->nombre(f), f->sabe->area(f));
}
// endregion

int main(void) {
  struct figura una = {&CUADRADO, 3};
  cuenta(&una);
}
