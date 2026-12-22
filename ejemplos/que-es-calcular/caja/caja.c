// La caja de las partículas en papel: a qué estados no se vuelve y qué se repite.
#include <stdio.h>
#include <string.h>

#define ANCHO 10
#define CUANTAS 4

struct particula { int x; int v; };

struct particula paso(struct particula p) {
  int nueva = p.x + p.v;
  if (nueva < 0 || nueva >= ANCHO) {
    p.v = -p.v;
    p.x = p.x + p.v;
  } else {
    p.x = nueva;
  }
  return p;
}

void dibujar(const struct particula caja[], char fila[]) {
  memset(fila, '.', ANCHO);
  fila[ANCHO] = '\0';
  for (int i = 0; i < CUANTAS; i++) fila[caja[i].x] = 'o';
}

int main(void) {
  // Una partícula sola: ¿a qué estados no lleva el paso desde ninguno?
  int alcanzado[ANCHO][2] = {{0}};
  for (int x = 0; x < ANCHO; x++)
    for (int s = 0; s < 2; s++) {
      struct particula q = paso((struct particula){x, s == 0 ? 1 : -1});
      alcanzado[q.x][q.v == 1 ? 0 : 1] = 1;
    }
  printf("estados a los que no lleva ningún paso:");
  for (int x = 0; x < ANCHO; x++)
    for (int s = 0; s < 2; s++)
      if (!alcanzado[x][s]) printf(" (%d, %s)", x, s == 0 ? "+1" : "-1");
  printf("\n");

  // Las cuatro del capítulo, durante 1000 pasos.
  struct particula caja[CUANTAS] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};
  struct particula inicio[CUANTAS], uno[CUANTAS];
  char dibujo0[ANCHO + 1], fila[ANCHO + 1];
  memcpy(inicio, caja, sizeof caja);
  dibujar(caja, dibujo0);
  int compartidas[CUANTAS] = {0};
  for (int t = 0; t <= 1000; t++) {
    if (t == 1) memcpy(uno, caja, sizeof caja);
    dibujar(caja, fila);
    int mismo0 = memcmp(caja, inicio, sizeof caja) == 0;
    if (t > 0 && t <= 40 && strcmp(fila, dibujo0) == 0)
      printf("t = %d: %s, el dibujo de t = 0, %s\n", t, fila, mismo0 ? "y su estado" : "pero no su estado");
    if (t > 1 && t <= 40 && memcmp(caja, uno, sizeof caja) == 0) printf("t = %d: el mismo estado que en t = 1\n", t);
    if (t > 0 && mismo0) printf("t = %d: vuelve el estado de t = 0\n", t);
    for (int i = 0; i < CUANTAS; i++)
      for (int j = 0; j < CUANTAS; j++)
        if (i != j && caja[i].x == caja[j].x) compartidas[i]++;
    for (int i = 0; i < CUANTAS; i++) caja[i] = paso(caja[i]);
  }
  printf("veces que cada una comparte casilla en 1001 filas:");
  for (int i = 0; i < CUANTAS; i++) printf(" %d", compartidas[i]);
  printf("\n");
  return 0;
}
