// Cuánto tardaría cada cantidad de pasos a mil millones de pasos por segundo.
#include <math.h>
#include <stdio.h>

const double PASOS_POR_SEGUNDO = 1e9;
const double UN_SIGLO = 36525.0 * 24 * 3600;

void escribir(double pasos) {
  double s = pasos / PASOS_POR_SEGUNDO;
  if (s < 1e-6) {
    printf(" %8.0f ns    ", s * 1e9);
  } else if (s < 1e-3) {
    printf(" %8.3g us    ", s * 1e6);
  } else if (s < 1) {
    printf(" %8.3g ms    ", s * 1e3);
  } else if (s < 3600) {
    printf(" %8.0f s     ", s);
  } else if (s < UN_SIGLO / 10) {
    printf(" %8.0f h     ", s / 3600);
  } else if (s < 1e300) {
    printf(" %8.2g siglos", s / UN_SIGLO);
  } else {
    printf("    no cabe en un double");
  }
}

int main(void) {
  double tamanos[] = {10, 20, 50, 100, 1000, 1e6, 1e9};
  int cuantos = sizeof tamanos / sizeof tamanos[0];
  printf("         n            n          n log n         n^2             n^3             2^n\n");
  for (int i = 0; i < cuantos; i++) {
    double n = tamanos[i];
    printf("%10.0f", n);
    escribir(n);
    escribir(n * log2(n));
    escribir(n * n);
    escribir(n * n * n);
    escribir(pow(2, n));
    printf("\n");
  }
  return 0;
}
