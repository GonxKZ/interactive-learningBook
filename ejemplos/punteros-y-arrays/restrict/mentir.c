// Sumar a cada elemento el primero del propio array.
#include <stdio.h>

void sumar(int *v, int *n, int cuantos);
void sumar_aparte(int *restrict v, int *restrict n, int cuantos);

int main(void) {
  int uno[4] = {1, 10, 20, 30};
  int otro[4] = {1, 10, 20, 30};
  sumar(uno, &uno[0], 4);
  sumar_aparte(otro, &otro[0], 4); // la promesa es falsa
  printf("sumar:        %d %d %d %d\n", uno[0], uno[1], uno[2], uno[3]);
  printf("sumar_aparte: %d %d %d %d\n", otro[0], otro[1], otro[2], otro[3]);
  return 0;
}
