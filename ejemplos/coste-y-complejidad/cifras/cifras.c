// Fibonacci con números de todas las cifras que hagan falta, nueve en cada celda.
#include <stdio.h>

enum { CELDAS = 4000, BASE = 1000000000 };

long sumas_de_celdas = 0;

struct numero {
  int cuantas;
  int celda[CELDAS]; // la 0 lleva las nueve cifras de menos valor
};

// region: sumar
// Suma b a a, celda a celda, llevándose una cuando una celda pasa de nueve cifras.
void sumar(struct numero *a, const struct numero *b) {
  int llevo = 0;
  for (int i = 0; i < b->cuantas || llevo > 0; i++) {
    if (i == a->cuantas) {
      a->celda[i] = 0;
      a->cuantas++;
    }
    int suma = a->celda[i] + (i < b->cuantas ? b->celda[i] : 0) + llevo;
    llevo = suma >= BASE;
    a->celda[i] = llevo ? suma - BASE : suma;
    sumas_de_celdas++;
  }
}
// endregion

void escribir(const struct numero *a) {
  printf("%d", a->celda[a->cuantas - 1]);
  for (int i = a->cuantas - 2; i >= 0; i--) {
    printf("%09d", a->celda[i]);
  }
}

int main(void) {
  static struct numero par[2]; // fib(0) y fib(1) para empezar; al ser static, nace a cero
  par[0].cuantas = 1;
  par[1].cuantas = 1;
  par[1].celda[0] = 1;
  int calculado = 1;
  int paradas[] = {100, 200, 10000, 20000, 40000, 80000};
  for (int p = 0; p < 6; p++) {
    while (calculado < paradas[p]) {
      calculado++;
      sumar(&par[calculado % 2], &par[(calculado + 1) % 2]);
    }
    const struct numero *f = &par[calculado % 2];
    printf("fib(%5d): %4d celdas, %8ld sumas de celdas", calculado, f->cuantas, sumas_de_celdas);
    if (calculado <= 200) {
      printf(", vale ");
      escribir(f);
    }
    printf("\n");
  }
  return 0;
}
