#include "conjunto.h"
#include <stdbit.h>
#include <stdint.h>
#include <stdlib.h>

struct conjunto {
  uint64_t bits;   /* el bit n está a 1 si n está dentro */
};

static bool cabe(int n) { return 0 <= n && n < 64; }

conjunto *conjunto_nuevo(void) { return calloc(1, sizeof(conjunto)); }
void conjunto_suelta(conjunto *c) { free(c); }

bool conjunto_tiene(const conjunto *c, int n) { return cabe(n) && (c->bits >> n & 1) == 1; }

bool conjunto_mete(conjunto *c, int n) {
  if (!cabe(n)) return false;
  c->bits |= UINT64_C(1) << n;
  return true;
}

int conjunto_cuantos(const conjunto *c) { return (int)stdc_count_ones(c->bits); }
