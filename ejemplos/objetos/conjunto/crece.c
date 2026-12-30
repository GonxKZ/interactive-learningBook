#include "conjunto.h"
#include <stdlib.h>

struct conjunto {
  int cuantos, caben;
  int *numeros;
};

conjunto *conjunto_nuevo(void) { return calloc(1, sizeof(conjunto)); }

void conjunto_suelta(conjunto *c) {
  if (c != nullptr) free(c->numeros);
  free(c);
}

bool conjunto_tiene(const conjunto *c, int n) {
  for (int i = 0; i < c->cuantos; i++)
    if (c->numeros[i] == n) return true;
  return false;
}

bool conjunto_mete(conjunto *c, int n) {
  if (conjunto_tiene(c, n)) return true;
  if (c->cuantos == c->caben) {
    int mas = c->caben == 0 ? 8 : 2 * c->caben;
    int *otros = realloc(c->numeros, (size_t)mas * sizeof *otros);
    if (otros == nullptr) return false;
    c->numeros = otros;
    c->caben = mas;
  }
  c->numeros[c->cuantos++] = n;
  return true;
}

int conjunto_cuantos(const conjunto *c) { return c->cuantos; }
