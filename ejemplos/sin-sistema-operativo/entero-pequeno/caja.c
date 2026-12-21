#include "caja.h"

#define ANCHO 10

struct particula {
  char x; // casilla, de la 0 a la 9
  char v; // +1 o -1
};

static void paso(struct particula *p) {
  int nueva = p->x + p->v;
  if (nueva < 0 || nueva >= ANCHO) {
    p->v = -p->v;
    nueva = p->x + p->v;
  }
  p->x = nueva;
}

unsigned simular(int pasos) {
  struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};
  int n = sizeof caja / sizeof caja[0];
  for (int t = 0; t < pasos; t++) {
    for (int i = 0; i < n; i++) {
      paso(&caja[i]);
    }
  }
  unsigned huella = 0u;
  for (int i = 0; i < n; i++) {
    huella = huella * 31u + (unsigned)caja[i].x;
  }
  return huella;
}
