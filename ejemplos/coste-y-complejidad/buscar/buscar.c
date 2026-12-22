// Cuántas casillas mira una búsqueda de principio a fin, según lo que se le pida.
#include <stdio.h>

enum { N = 1000, BUSQUEDAS = 1000000 };

unsigned semilla = 2026;

// Un número entre 0 y tope - 1, sacado de una receta que siempre da los mismos.
int azar(int tope) {
  semilla = semilla * 1103515245u + 12345u;
  unsigned alto = semilla / 65536u;
  semilla = semilla * 1103515245u + 12345u;
  return (int)((alto * 65536u + semilla / 65536u) % (unsigned)tope);
}

// region: mirar
int casillas_miradas(const int lista[], int n, int x) {
  for (int i = 0; i < n; i++) {
    if (lista[i] == x) {
      return i + 1;
    }
  }
  return n;
}
// endregion

int main(void) {
  int lista[N];
  for (int i = 0; i < N; i++) {
    lista[i] = i;
  }
  long todas_igual = 0;
  long casi_siempre_las_primeras = 0;
  long ninguna = 0;
  for (int b = 0; b < BUSQUEDAS; b++) {
    todas_igual += casillas_miradas(lista, N, azar(N));
    int x = azar(10) < 9 ? azar(100) : 100 + azar(N - 100);
    casi_siempre_las_primeras += casillas_miradas(lista, N, x);
    ninguna += casillas_miradas(lista, N, -1);
  }
  printf("casillas miradas de media, con %d numeros\n", N);
  printf("  se piden todos por igual:                %6.1f\n", (double)todas_igual / BUSQUEDAS);
  printf("  nueve de cada diez, de los 100 primeros: %6.1f\n",
         (double)casi_siempre_las_primeras / BUSQUEDAS);
  printf("  se pide uno que no esta:                 %6.1f\n", (double)ninguna / BUSQUEDAS);
  return 0;
}
