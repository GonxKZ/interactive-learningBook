#include "figura.h"
#include <stdio.h>

static double area_cuadrado(const struct figura *f) { return f->lado * f->lado; }
static const struct operaciones CUADRADO = {.area = area_cuadrado};

int main(void) {
  struct figura una = {&CUADRADO, 3};
  puts("el cuadrado ya existe");
  fflush(stdout);
  puts(una.sabe->nombre(&una));
}
