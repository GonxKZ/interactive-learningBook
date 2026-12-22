// La misma búsqueda con las dos preguntas del while cambiadas de orden.
#include <stdio.h>

struct particula {
  int x;
  int v;
};

int buscar(struct particula caja[], int n, int x) {
  int i = 0;
  while (caja[i].x != x && i < n) {
    i++;
  }
  return i;
}

int main(void) {
  struct particula caja[] = {{8, -1}, {7, 1}, {1, -1}, {1, 1}};
  printf("la casilla 5 da el indice %d\n", buscar(caja, 4, 5));
  return 0;
}
