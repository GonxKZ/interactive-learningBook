// Mirar uno a uno o partir por la mitad: a partir de qué tamaño gana la segunda.
#include <stdio.h>
#include <time.h>

enum { MAXIMO = 4096, BUSQUEDAS = 4000000, VECES = 7 };

enum manera { UNO_A_UNO, POR_MITADES };

int uno_a_uno(const int lista[], int n, int x) {
  int i = 0;
  while (i < n && lista[i] != x) {
    i++;
  }
  return i;
}

int por_mitades(const int lista[], int n, int x) {
  int desde = 0;
  int hasta = n;
  while (desde < hasta) {
    int medio = desde + (hasta - desde) / 2;
    if (lista[medio] < x) {
      desde = medio + 1;
    } else {
      hasta = medio;
    }
  }
  return desde;
}

volatile int usado; // para que el compilador no quite búsquedas cuyo resultado nadie mira

double cronometrar(enum manera manera, const int lista[], int n, const int pedidos[]) {
  int busquedas = n > 256 ? BUSQUEDAS / 16 : BUSQUEDAS;
  double mejor = 1e9;
  for (int v = 0; v < VECES; v++) {
    int suma = 0;
    clock_t antes = clock();
    for (int b = 0; b < busquedas; b++) {
      int x = pedidos[b % MAXIMO] % n;
      suma += manera == UNO_A_UNO ? uno_a_uno(lista, n, x) : por_mitades(lista, n, x);
    }
    double ns = (double)(clock() - antes) / CLOCKS_PER_SEC * 1e9 / busquedas;
    usado = suma;
    if (ns < mejor) {
      mejor = ns;
    }
  }
  return mejor;
}

int main(void) {
  static int lista[MAXIMO];
  static int pedidos[MAXIMO];
  unsigned semilla = 2026;
  for (int i = 0; i < MAXIMO; i++) {
    lista[i] = i;
    semilla = semilla * 1103515245u + 12345u;
    pedidos[i] = (int)(semilla / 65536u % MAXIMO);
  }
  printf("    n  uno a uno  por mitades\n");
  for (int n = 4; n <= MAXIMO; n *= 2) {
    double uno = cronometrar(UNO_A_UNO, lista, n, pedidos);
    double mitades = cronometrar(POR_MITADES, lista, n, pedidos);
    printf("%5d  %6.1f ns    %6.1f ns\n", n, uno, mitades);
  }
  return 0;
}
