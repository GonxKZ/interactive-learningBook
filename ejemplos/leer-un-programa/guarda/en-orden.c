// Como el buscar de particulas.c, pero devuelve el índice: primero mira si i está dentro y después lee caja[i].
#include <stdio.h>

struct particula {
  int x;
  int v;
};

int buscar(struct particula caja[], int n, int x) {
  int i = 0;
  while (i < n && caja[i].x != x) {
    i++;
  }
  return i;
}

int main(void) {
  struct particula caja[] = {{8, -1}, {7, 1}, {1, -1}, {1, 1}};
  printf("la casilla 5 da el indice %d\n", buscar(caja, 4, 5));
  return 0;
}
