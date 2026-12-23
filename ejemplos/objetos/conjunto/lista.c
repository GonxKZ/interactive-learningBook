#include "conjunto.h"
#include <stdlib.h>

struct conjunto {
  int cuantos;
  int numeros[100];
};

conjunto *conjunto_nuevo(void) { return calloc(1, sizeof(conjunto)); }
void conjunto_suelta(conjunto *c) { free(c); }

bool conjunto_tiene(const conjunto *c, int n) {
  for (int i = 0; i < c->cuantos; i++)
    if (c->numeros[i] == n) return true;
  return false;
}

bool conjunto_mete(conjunto *c, int n) {
  if (conjunto_tiene(c, n)) return true;
  if (c->cuantos == 100) return false;
  c->numeros[c->cuantos++] = n;
  return true;
}

int conjunto_cuantos(const conjunto *c) { return c->cuantos; }
