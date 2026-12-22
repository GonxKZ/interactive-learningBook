// El tamaño más grande que se resuelve en una hora, hoy y con una máquina mil veces más rápida.
#include <math.h>
#include <stdio.h>

double pasos(int caso, double n) {
  switch (caso) {
    case 0:
      return n;
    case 1:
      return n * log2(n);
    case 2:
      return n * n;
    case 3:
      return n * n * n;
    default:
      return pow(2, n);
  }
}

// El mayor n entero cuyos pasos caben en el presupuesto, buscándolo por mitades.
double mayor_tamano(int caso, double presupuesto) {
  double desde = 1;
  double hasta = 1e16;
  while (hasta - desde > 1) {
    double medio = floor((desde + hasta) / 2);
    if (pasos(caso, medio) <= presupuesto) {
      desde = medio;
    } else {
      hasta = medio;
    }
  }
  return desde;
}

int main(void) {
  const char *nombres[] = {"n", "n log n", "n^2", "n^3", "2^n"};
  double una_hora = 3600 * 1e9;
  printf("pasos          hoy   mil veces mas rapida\n");
  for (int caso = 0; caso < 5; caso++) {
    double hoy = mayor_tamano(caso, una_hora);
    double luego = mayor_tamano(caso, una_hora * 1000);
    printf("%-7s %10.3g %12.3g\n", nombres[caso], hoy, luego);
  }
  return 0;
}
