// Dos funciones que suman la velocidad de una partícula a su posición.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

void avanzar_punto(struct particula p) {
  p.x = p.x + p.v;
}

void avanzar_flecha(struct particula *p) {
  p->x = p->x + p->v;
}

int main(void) {
  struct particula a = {3, 1};
  avanzar_punto(a);
  printf("despues de avanzar_punto:  x = %d\n", a.x);
  avanzar_flecha(&a);
  printf("despues de avanzar_flecha: x = %d\n", a.x);
  return 0;
}
