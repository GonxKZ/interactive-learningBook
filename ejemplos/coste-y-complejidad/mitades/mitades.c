// Cuántas veces hay que partir por la mitad para encontrar un número en una lista ordenada.
#include <stdio.h>

// region: buscar
int preguntas = 0;

// Devuelve el lugar de x en lista, que está ordenada de menor a mayor, o -1 si no está.
int buscar(const int lista[], int n, int x) {
  int desde = 0;
  int hasta = n;
  while (desde < hasta) {
    int medio = desde + (hasta - desde) / 2;
    preguntas++;
    if (lista[medio] == x) {
      return medio;
    }
    if (lista[medio] < x) {
      desde = medio + 1;
    } else {
      hasta = medio;
    }
  }
  return -1;
}
// endregion

int main(void) {
  static int lista[1048576];
  for (int i = 0; i < 1048576; i++) {
    lista[i] = 2 * i;
  }
  for (int n = 1; n <= 1048576; n *= 32) {
    int peor = 0;
    for (int x = -1; x <= 2 * n; x++) {
      preguntas = 0;
      buscar(lista, n, x);
      if (preguntas > peor) {
        peor = preguntas;
      }
    }
    printf("%7d numeros: %2d preguntas como mucho\n", n, peor);
  }
  return 0;
}
