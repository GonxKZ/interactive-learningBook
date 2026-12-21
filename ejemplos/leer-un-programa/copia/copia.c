// Una función que recibe una copia de la partícula y otra que recibe su dirección.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

void avanzar_copia(struct particula p) {
  p.x = p.x + p.v; // cambia la copia, que desaparece al volver
}

void avanzar(struct particula *p) {
  p->x = p->x + p->v; // cambia la partícula de quien llama
}

int main(void) {
  struct particula a = {3, 1};
  avanzar_copia(a);
  printf("despues de avanzar_copia: x = %d\n", a.x);
  avanzar(&a);
  printf("despues de avanzar:       x = %d\n", a.x);
  return 0;
}
