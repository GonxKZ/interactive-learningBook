// Como dibujar, pero escribe cuántas partículas hay en cada casilla.
#include <stdio.h>

#define ANCHO 10

struct particula {
  int x;
  int v;
};

void contar(const struct particula caja[], int n, char fila[]) {
  for (int casilla = 0; casilla < ANCHO; casilla++) {
    fila[casilla] = '.';
  }
  for (int i = 0; i < n; i++) {
    int x = caja[i].x;
    if (fila[x] == '.') {
      fila[x] = '1';
    } else {
      fila[x]++;
    }
  }
  fila[ANCHO] = '\0';
}

int main(void) {
  struct particula caja[] = {{8, -1}, {7, 1}, {1, -1}, {1, 1}};
  char fila[ANCHO + 1];
  contar(caja, 4, fila);
  printf("%s\n", fila);
  return 0;
}
